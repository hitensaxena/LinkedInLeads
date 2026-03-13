import { randomUUID } from "node:crypto";

import {
  getWorkspaceState,
  queueScheduledSend,
  recordReply,
  recordSendAttempt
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

  for (const send of candidates) {
    await recordSendAttempt(actor, send, "success");
  }

  return candidates.length;
}

export async function syncMockReplies(actor: ActorContext, campaignId?: string) {
  const state = await getWorkspaceState(actor);
  const sentDrafts = state.scheduledSends.filter(
    (send) => send.status === "sent" && (!campaignId || send.campaignId === campaignId)
  );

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
