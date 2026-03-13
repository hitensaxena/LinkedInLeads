"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireActorContext } from "@/lib/auth";
import { startDiscoveryAgentRun } from "@/lib/discovery-agent";
import { generateDraftFromEvidence } from "@/lib/gemini";
import { buildGoogleOAuthUrl, isGoogleConfigured } from "@/lib/google";
import {
  approveCandidateToLead,
  appendAuditEvent,
  createCampaign,
  getWorkspaceState,
  rejectCandidate,
  saveDraft,
  updateCampaignApproval,
  updateGmailConnection
} from "@/lib/repository";
import { runMockGmailScheduler, scheduleApprovedCampaign, syncMockReplies } from "@/lib/outreach";
import type { CampaignInput } from "@/types/domain";

function splitCSV(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function createCampaignAction(formData: FormData) {
  const actor = await requireActorContext();
  const input: CampaignInput = {
    name: String(formData.get("name") ?? ""),
    offer: String(formData.get("offer") ?? ""),
    geography: String(formData.get("geography") ?? ""),
    icpSummary: String(formData.get("icpSummary") ?? ""),
    keywords: splitCSV(formData.get("keywords")),
    negativeKeywords: splitCSV(formData.get("negativeKeywords")),
    personSignals: splitCSV(formData.get("personSignals")),
    companySignals: splitCSV(formData.get("companySignals")),
    postSignals: splitCSV(formData.get("postSignals")),
    messagingStrategy: String(formData.get("messagingStrategy") ?? ""),
    sendPolicy: {
      dailyCap: Number(formData.get("dailyCap") ?? 20),
      hourlyCap: Number(formData.get("hourlyCap") ?? 5),
      minDelayMinutes: Number(formData.get("minDelayMinutes") ?? 20),
      allowedWindowStart: String(formData.get("allowedWindowStart") ?? "09:00"),
      allowedWindowEnd: String(formData.get("allowedWindowEnd") ?? "17:30"),
      stopOnReply: String(formData.get("stopOnReply") ?? "on") === "on",
      bounceRateThreshold: Number(formData.get("bounceRateThreshold") ?? 5)
    }
  };

  await createCampaign(actor, input);
  revalidatePath("/");
}

export async function startDiscoveryRunAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  const state = await getWorkspaceState(actor);
  const campaign = state.campaigns.find((item) => item.id === campaignId);

  if (!campaign) {
    throw new Error("Campaign not found.");
  }

  await startDiscoveryAgentRun(actor, campaign);
  revalidatePath("/");
}

export async function reviewCandidateAction(formData: FormData) {
  const actor = await requireActorContext();
  const candidateId = String(formData.get("candidateId") ?? "");
  const decision = String(formData.get("decision") ?? "");

  if (decision === "approve") {
    await approveCandidateToLead(actor, candidateId);
  } else if (decision === "reject") {
    await rejectCandidate(actor, candidateId);
  } else {
    throw new Error("Invalid review decision.");
  }

  revalidatePath("/");
}

export async function generateDraftAction(formData: FormData) {
  const actor = await requireActorContext();
  const leadId = String(formData.get("leadId") ?? "");
  const state = await getWorkspaceState(actor);
  const lead = state.leads.find((item) => item.id === leadId);

  if (!lead) {
    throw new Error("Lead not found.");
  }

  const campaign = state.campaigns.find((item) => item.id === lead.campaignId);
  if (!campaign) {
    throw new Error("Campaign not found.");
  }

  const signals = state.leadSignals.filter((item) => item.leadId === leadId);
  const contacts = state.contactCandidates.filter((item) => item.leadId === leadId);
  const version =
    state.messageDrafts
      .filter((item) => item.leadId === leadId)
      .reduce((highest, draft) => Math.max(highest, draft.version), 0) + 1;

  const draft = await generateDraftFromEvidence({
    campaign,
    lead,
    signals,
    contacts,
    version
  });

  await saveDraft(actor, draft);
  revalidatePath("/");
}

export async function approveCampaignSampleAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  await updateCampaignApproval(actor, campaignId, "sample_approved");
  revalidatePath("/");
}

export async function launchCampaignAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  const state = await getWorkspaceState(actor);
  const campaign = state.campaigns.find((item) => item.id === campaignId);

  if (!campaign) {
    throw new Error("Campaign not found.");
  }

  const activatedCampaign = await updateCampaignApproval(actor, campaignId, "active");
  await scheduleApprovedCampaign(actor, activatedCampaign);
  revalidatePath("/");
}

export async function pauseCampaignAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  await updateCampaignApproval(actor, campaignId, "paused");
  revalidatePath("/");
}

export async function emergencyStopCampaignAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  await updateCampaignApproval(actor, campaignId, "emergency_stopped");
  revalidatePath("/");
}

export async function runSchedulerAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  await runMockGmailScheduler(actor, campaignId);
  revalidatePath("/");
}

export async function syncRepliesAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  await syncMockReplies(actor, campaignId);
  revalidatePath("/");
}

export async function connectGmailAction() {
  const actor = await requireActorContext();

  if (!isGoogleConfigured()) {
    await updateGmailConnection(actor, actor.memberId, "attention_required");
    await appendAuditEvent(actor, {
      actorMemberId: actor.memberId,
      eventType: "gmail.oauth_missing_config",
      detail: "Google OAuth is not configured in the local environment."
    });
    redirect("/?gmail=missing-config");
  }

  const stateToken = Buffer.from(
    JSON.stringify({
      workspaceId: actor.workspaceId,
      memberId: actor.memberId,
      nonce: randomUUID()
    })
  ).toString("base64url");

  redirect(buildGoogleOAuthUrl(stateToken));
}

export async function seedApiAuditAction(formData: FormData) {
  const actor = await requireActorContext();
  const campaignId = String(formData.get("campaignId") ?? "");
  await appendAuditEvent(actor, {
    campaignId,
    actorMemberId: actor.memberId,
    eventType: "api.endpoint_called",
    detail: `External endpoint invoked for campaign ${campaignId || "n/a"} (${randomUUID().slice(0, 8)}).`
  });
  revalidatePath("/");
}
