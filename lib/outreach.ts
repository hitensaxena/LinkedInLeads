import { randomUUID } from "node:crypto";

import {
  getGmailThread,
  refreshGoogleAccessToken,
  sendGmailMessage
} from "@/lib/google";
import {
  getGmailConnectionForMember,
  getWorkspaceState,
  queueScheduledSend,
  recordReply,
  recordSendAttempt,
  refreshStoredGmailAccessToken,
  updateGmailHistoryId
} from "@/lib/repository";
import type {
  ActorContext,
  Campaign,
  MessageDraft,
  ReplyEvent,
  ScheduledSend
} from "@/types/domain";

function plusMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

async function getUsableGmailConnection(actor: ActorContext) {
  const connection = await getGmailConnectionForMember(actor);
  const expiresAt = connection.tokenExpiresAt
    ? new Date(connection.tokenExpiresAt).getTime()
    : 0;
  const refreshThreshold = Date.now() + 60 * 1000;

  if (connection.accessToken && expiresAt > refreshThreshold) {
    return connection;
  }

  if (!connection.refreshToken) {
    return connection;
  }

  const refreshed = await refreshGoogleAccessToken(connection.refreshToken);
  const nextExpiry = new Date(Date.now() + refreshed.expires_in * 1000).toISOString();
  await refreshStoredGmailAccessToken(actor, refreshed.access_token, nextExpiry);

  return {
    ...connection,
    accessToken: refreshed.access_token,
    tokenExpiresAt: nextExpiry
  };
}

export async function scheduleApprovedCampaign(actor: ActorContext, campaign: Campaign) {
  const state = await getWorkspaceState(actor);
  const contactsByLead = new Map(
    state.contactCandidates.map((candidate) => [candidate.leadId, candidate])
  );

  const eligibleDrafts = state.messageDrafts.filter(
    (draft) =>
      draft.campaignId === campaign.id &&
      (draft.status === "approved_sample" || draft.status === "generated")
  );

  const baseTime = new Date();
  const scheduled: ScheduledSend[] = [];

  for (const [index, draft] of eligibleDrafts
    .filter((item) => contactsByLead.has(item.leadId))
    .slice(0, campaign.sendPolicy.dailyCap)
    .entries()) {
    const contact = contactsByLead.get(draft.leadId);
    if (!contact || contact.method !== "email") {
      continue;
    }

    const send: ScheduledSend = {
      id: randomUUID(),
      workspaceId: campaign.workspaceId,
      campaignId: campaign.id,
      leadId: draft.leadId,
      draftId: draft.id,
      contactCandidateId: contact.id,
      plannedFor: plusMinutes(
        baseTime,
        index * Math.max(campaign.sendPolicy.minDelayMinutes, 1)
      ).toISOString(),
      status: "queued",
      provider: "gmail"
    };

    await queueScheduledSend(actor, send, "queued");
    scheduled.push(send);
  }

  return scheduled;
}

export async function runMockGmailScheduler(actor: ActorContext, campaignId?: string) {
  const state = await getWorkspaceState(actor);
  const candidates = state.scheduledSends.filter(
    (send) => send.status === "queued" && (!campaignId || send.campaignId === campaignId)
  );
  const draftsById = new Map(state.messageDrafts.map((draft) => [draft.id, draft]));
  const contactsById = new Map(
    state.contactCandidates.map((candidate) => [candidate.id, candidate])
  );
  const connection = await getUsableGmailConnection(actor);
  const canSendRealEmail =
    connection.status === "connected" &&
    connection.accessToken &&
    connection.email &&
    connection.hasRefreshToken;

  for (const send of candidates) {
    if (canSendRealEmail) {
      const draft = draftsById.get(send.draftId);
      const contact = contactsById.get(send.contactCandidateId);

      if (!draft || !contact || contact.method !== "email") {
        await recordSendAttempt(actor, send, "error", "Missing draft or email contact.");
        continue;
      }

      try {
        const gmailSend = await sendGmailMessage({
          accessToken: connection.accessToken!,
          from: connection.email,
          to: contact.value,
          subject: draft.subjectLine,
          body: draft.emailBody
        });

        await recordSendAttempt(
          actor,
          {
            ...send,
            providerMessageId: gmailSend.id,
            providerThreadId: gmailSend.threadId
          },
          "success"
        );
      } catch (error) {
        await recordSendAttempt(
          actor,
          send,
          "error",
          error instanceof Error ? error.message : "Unknown Gmail send failure."
        );
      }
      continue;
    }

    await recordSendAttempt(
      actor,
      {
        ...send,
        providerMessageId: `gmail-${send.leadId.slice(0, 8)}-${Date.now()}`,
        providerThreadId: `thread-${send.leadId.slice(0, 8)}`
      },
      "success"
    );
  }

  return candidates.length;
}

export async function syncMockReplies(actor: ActorContext, campaignId?: string) {
  const state = await getWorkspaceState(actor);
  const sentDrafts = state.scheduledSends.filter(
    (send) => send.status === "sent" && (!campaignId || send.campaignId === campaignId)
  );
  const existingReplyThreadIds = new Set(state.replyEvents.map((event) => event.threadId));
  const connection = await getUsableGmailConnection(actor);

  if (
    connection.status === "connected" &&
    connection.accessToken &&
    sentDrafts.some((send) => send.providerThreadId)
  ) {
    for (const send of sentDrafts) {
      if (!send.providerThreadId || existingReplyThreadIds.has(send.providerThreadId)) {
        continue;
      }

      try {
        const thread = await getGmailThread(connection.accessToken, send.providerThreadId);
        const messages = thread.messages ?? [];
        if (messages.length <= 1) {
          continue;
        }

        const latest = messages[messages.length - 1];
        const fromHeader =
          latest.payload?.headers?.find((header) => header.name.toLowerCase() === "from")
            ?.value ?? "";

        if (fromHeader.toLowerCase().includes(connection.email.toLowerCase())) {
          continue;
        }

        const reply: ReplyEvent = {
          id: randomUUID(),
          leadId: send.leadId,
          campaignId: send.campaignId,
          threadId: thread.id,
          eventType: "reply",
          createdAt: new Date().toISOString()
        };

        await recordReply(actor, reply);
        if (thread.historyId) {
          await updateGmailHistoryId(actor, thread.historyId);
        }
        return reply;
      } catch {
        // Fall through to existing mock behavior when real sync can't complete.
      }
    }
  }

  const newestSend = sentDrafts[0];
  if (!newestSend) {
    return null;
  }

  const reply: ReplyEvent = {
    id: randomUUID(),
    leadId: newestSend.leadId,
    campaignId: newestSend.campaignId,
    threadId: newestSend.providerMessageId ?? `thread-${newestSend.id}`,
    eventType: "reply",
    createdAt: new Date().toISOString()
  };

  await recordReply(actor, reply);
  return reply;
}

export function getCampaignPerformance(campaign: Campaign, drafts: MessageDraft[]) {
  const approvedDrafts = drafts.filter((draft) => draft.status === "approved_sample").length;
  return {
    approvedDrafts,
    dailyCap: campaign.sendPolicy.dailyCap,
    hourlyCap: campaign.sendPolicy.hourlyCap
  };
}
