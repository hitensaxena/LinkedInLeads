import { randomUUID } from "node:crypto";

import { readSeedWorkspaceState } from "@/lib/file-db";
import { createSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
  ActorContext,
  AppDataSource,
  ApprovalState,
  AuditEvent,
  Campaign,
  CampaignInput,
  ContactCandidate,
  DiscoveryCandidate,
  DiscoveryRun,
  GmailConnection,
  Lead,
  LeadSignal,
  MessageDraft,
  ReplyEvent,
  ScheduledSend,
  SendAttempt,
  WorkspaceState
} from "@/types/domain";

type DbRow = Record<string, unknown>;

function rowString(row: DbRow, key: string) {
  return String(row[key] ?? "");
}

function rowOptionalString(row: DbRow, key: string) {
  const value = row[key];
  return value == null ? undefined : String(value);
}

function rowNumber(row: DbRow, key: string) {
  return Number(row[key] ?? 0);
}

function rowBoolean(row: DbRow, key: string) {
  return Boolean(row[key]);
}

function rowStringArray(row: DbRow, key: string) {
  const value = row[key];
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function rowJsonObject<T>(row: DbRow, key: string) {
  return (row[key] ?? {}) as T;
}

function now() {
  return new Date().toISOString();
}

function normalizeLinkedInUrl(url: string) {
  return url.trim().replace(/\/+$/, "").toLowerCase();
}

function dedupeKeyForLead(candidate: Pick<DiscoveryCandidate, "fullName" | "company" | "linkedinProfileUrl">) {
  const normalized = normalizeLinkedInUrl(candidate.linkedinProfileUrl);
  return normalized || `${candidate.fullName}:${candidate.company}`.toLowerCase();
}

function requireAdminClient() {
  const admin = createSupabaseAdminClient();

  if (!admin) {
    throw new Error("Supabase is not configured. Add Supabase env vars to continue.");
  }

  return admin;
}

function mapCampaign(row: DbRow): Campaign {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    ownerMemberId: rowString(row, "owner_member_id"),
    name: rowString(row, "name"),
    offer: rowString(row, "offer"),
    geography: rowString(row, "geography"),
    icpSummary: rowString(row, "icp_summary"),
    keywords: rowStringArray(row, "keywords"),
    negativeKeywords: rowStringArray(row, "negative_keywords"),
    personSignals: rowStringArray(row, "person_signals"),
    companySignals: rowStringArray(row, "company_signals"),
    postSignals: rowStringArray(row, "post_signals"),
    messagingStrategy: rowString(row, "messaging_strategy"),
    discoveryMode: rowString(row, "discovery_mode") as Campaign["discoveryMode"],
    approvalState: rowString(row, "approval_state") as Campaign["approvalState"],
    sendPolicy: rowJsonObject<Campaign["sendPolicy"]>(row, "send_policy"),
    sampleApprovedBy: rowOptionalString(row, "sample_approved_by"),
    sampleApprovedAt: rowOptionalString(row, "sample_approved_at"),
    createdAt: rowString(row, "created_at"),
    updatedAt: rowString(row, "updated_at")
  };
}

function mapLead(row: DbRow): Lead {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    campaignId: rowString(row, "campaign_id"),
    fullName: rowString(row, "full_name"),
    title: rowString(row, "title"),
    company: rowString(row, "company"),
    location: rowString(row, "location"),
    linkedinProfileUrl: rowString(row, "linkedin_profile_url"),
    normalizedLinkedinProfileUrl: rowString(row, "normalized_linkedin_profile_url"),
    companyWebsite: rowString(row, "company_website"),
    sourcePostUrl: rowString(row, "source_post_url"),
    fitScore: rowNumber(row, "fit_score"),
    status: rowString(row, "status") as Lead["status"],
    chosenContactMethod: rowString(row, "chosen_contact_method") as Lead["chosenContactMethod"],
    notes: rowString(row, "notes"),
    dedupeKey: rowString(row, "dedupe_key"),
    createdAt: rowString(row, "created_at"),
    updatedAt: rowString(row, "updated_at")
  };
}

function mapDiscoveryRun(row: DbRow): DiscoveryRun {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    campaignId: rowString(row, "campaign_id"),
    status: rowString(row, "status") as DiscoveryRun["status"],
    source: rowString(row, "source") as DiscoveryRun["source"],
    searchQuery: rowString(row, "search_query"),
    summary: rowString(row, "summary"),
    createdAt: rowString(row, "created_at"),
    updatedAt: rowString(row, "updated_at")
  };
}

function mapDiscoveryCandidate(row: DbRow): DiscoveryCandidate {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    campaignId: rowString(row, "campaign_id"),
    discoveryRunId: rowString(row, "discovery_run_id"),
    fullName: rowString(row, "full_name"),
    title: rowString(row, "title"),
    company: rowString(row, "company"),
    location: rowString(row, "location"),
    linkedinProfileUrl: rowString(row, "linkedin_profile_url"),
    companyWebsite: rowString(row, "company_website"),
    sourcePostUrl: rowString(row, "source_post_url"),
    postSnippet: rowString(row, "post_snippet"),
    confidence: rowNumber(row, "confidence"),
    summary: rowString(row, "summary"),
    personSignals: rowStringArray(row, "person_signals"),
    companySignals: rowStringArray(row, "company_signals"),
    postSignals: rowStringArray(row, "post_signals"),
    publicContactHints: rowStringArray(row, "public_contact_hints"),
    status: rowString(row, "status") as DiscoveryCandidate["status"],
    createdAt: rowString(row, "created_at"),
    updatedAt: rowString(row, "updated_at")
  };
}

function mapLeadSignal(row: DbRow): LeadSignal {
  return {
    id: rowString(row, "id"),
    leadId: rowString(row, "lead_id"),
    type: rowString(row, "type") as LeadSignal["type"],
    label: rowString(row, "label"),
    evidence: rowString(row, "evidence"),
    sourceUrl: rowString(row, "source_url"),
    confidence: rowNumber(row, "confidence")
  };
}

function mapContactCandidate(row: DbRow): ContactCandidate {
  return {
    id: rowString(row, "id"),
    leadId: rowString(row, "lead_id"),
    method: rowString(row, "method") as ContactCandidate["method"],
    value: rowString(row, "value"),
    source: rowString(row, "source"),
    confidence: rowNumber(row, "confidence"),
    verificationStatus: rowString(row, "verification_status") as ContactCandidate["verificationStatus"],
    selectedForSend: rowBoolean(row, "selected_for_send")
  };
}

function mapDraft(row: DbRow): MessageDraft {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    campaignId: rowString(row, "campaign_id"),
    leadId: rowString(row, "lead_id"),
    version: rowNumber(row, "version"),
    recommendedChannel: rowString(row, "recommended_channel") as MessageDraft["recommendedChannel"],
    recommendedContactId: rowOptionalString(row, "recommended_contact_id"),
    personalizationBrief: rowString(row, "personalization_brief"),
    subjectLine: rowString(row, "subject_line"),
    emailBody: rowString(row, "email_body"),
    followUp1: rowString(row, "follow_up_1"),
    followUp2: rowString(row, "follow_up_2"),
    linkedinDmDraft: rowOptionalString(row, "linkedin_dm_draft"),
    status: rowString(row, "status") as MessageDraft["status"],
    generatedAt: rowString(row, "generated_at"),
    approvedAt: rowOptionalString(row, "approved_at")
  };
}

function mapGmailConnection(row: DbRow): GmailConnection {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    memberId: rowString(row, "member_id"),
    email: rowString(row, "email"),
    status: rowString(row, "status") as GmailConnection["status"],
    scopes: rowStringArray(row, "scopes"),
    lastSyncedAt: rowOptionalString(row, "last_synced_at"),
    providerAccountId: rowOptionalString(row, "provider_account_id"),
    tokenExpiresAt: rowOptionalString(row, "token_expiry"),
    hasRefreshToken: Boolean(rowOptionalString(row, "refresh_token")),
    historyId: rowOptionalString(row, "history_id")
  };
}

function mapScheduledSend(row: DbRow): ScheduledSend {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    campaignId: rowString(row, "campaign_id"),
    leadId: rowString(row, "lead_id"),
    draftId: rowString(row, "draft_id"),
    contactCandidateId: rowString(row, "contact_candidate_id"),
    plannedFor: rowString(row, "planned_for"),
    status: rowString(row, "status") as ScheduledSend["status"],
    provider: rowString(row, "provider") as ScheduledSend["provider"],
    providerMessageId: rowOptionalString(row, "provider_message_id"),
    providerThreadId: rowOptionalString(row, "provider_thread_id")
  };
}

function mapSendAttempt(row: DbRow): SendAttempt {
  return {
    id: rowString(row, "id"),
    scheduledSendId: rowString(row, "scheduled_send_id"),
    attemptedAt: rowString(row, "attempted_at"),
    status: rowString(row, "status") as SendAttempt["status"],
    errorReason: rowOptionalString(row, "error_reason")
  };
}

function mapReplyEvent(row: DbRow): ReplyEvent {
  return {
    id: rowString(row, "id"),
    leadId: rowString(row, "lead_id"),
    campaignId: rowString(row, "campaign_id"),
    threadId: rowString(row, "thread_id"),
    eventType: rowString(row, "event_type") as ReplyEvent["eventType"],
    createdAt: rowString(row, "created_at")
  };
}

function mapAuditEvent(row: DbRow): AuditEvent {
  return {
    id: rowString(row, "id"),
    workspaceId: rowString(row, "workspace_id"),
    campaignId: rowOptionalString(row, "campaign_id"),
    leadId: rowOptionalString(row, "lead_id"),
    actorMemberId: rowOptionalString(row, "actor_member_id"),
    eventType: rowString(row, "event_type"),
    detail: rowString(row, "detail"),
    createdAt: rowString(row, "created_at")
  };
}

export function getAppDataSource(): AppDataSource {
  return isSupabaseConfigured() ? "supabase" : "seed";
}

export async function getWorkspaceState(actor: ActorContext): Promise<WorkspaceState> {
  const admin = requireAdminClient();

  const [
    workspaceResult,
    membersResult,
    campaignsResult,
    runsResult,
    candidatesResult,
    leadsResult,
    signalsResult,
    contactsResult,
    draftsResult,
    gmailResult,
    sequencesResult,
    sendsResult,
    attemptsResult,
    suppressionResult,
    auditResult
  ] = await Promise.all([
    admin.from("workspaces").select("*").eq("id", actor.workspaceId).single(),
    admin.from("members").select("*").eq("workspace_id", actor.workspaceId),
    admin.from("campaigns").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }),
    admin.from("discovery_runs").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }),
    admin.from("discovery_candidates").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }),
    admin.from("leads").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }),
    admin.from("lead_signals").select("*"),
    admin.from("contact_candidates").select("*"),
    admin.from("message_drafts").select("*").eq("workspace_id", actor.workspaceId).order("generated_at", { ascending: false }),
    admin.from("gmail_connections").select("*").eq("workspace_id", actor.workspaceId),
    admin.from("outreach_sequences").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }),
    admin.from("scheduled_sends").select("*").eq("workspace_id", actor.workspaceId).order("planned_for", { ascending: false }),
    admin.from("send_attempts").select("*").order("attempted_at", { ascending: false }),
    admin.from("suppression_entries").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }),
    admin.from("audit_events").select("*").eq("workspace_id", actor.workspaceId).order("created_at", { ascending: false }).limit(50)
  ]);

  if (workspaceResult.error || !workspaceResult.data) {
    throw new Error("Workspace not found for the authenticated operator.");
  }

  const leadIds = new Set((leadsResult.data ?? []).map((row) => row.id));
  const scheduledSendIds = new Set((sendsResult.data ?? []).map((row) => row.id));
  const campaignIds = new Set((campaignsResult.data ?? []).map((row) => row.id));

  const replies = campaignIds.size
    ? await admin
        .from("reply_events")
        .select("*")
        .in("campaign_id", Array.from(campaignIds))
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  return {
    workspace: {
      id: workspaceResult.data.id,
      name: workspaceResult.data.name,
      timezone: workspaceResult.data.timezone,
      createdAt: workspaceResult.data.created_at
    },
    members: (membersResult.data ?? []).map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      authUserId: row.auth_user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      createdAt: row.created_at
    })),
    campaigns: (campaignsResult.data ?? []).map(mapCampaign),
    discoveryRuns: (runsResult.data ?? []).map(mapDiscoveryRun),
    discoveryCandidates: (candidatesResult.data ?? []).map(mapDiscoveryCandidate),
    leads: (leadsResult.data ?? []).map(mapLead),
    leadSignals: (signalsResult.data ?? [])
      .filter((row) => leadIds.has(row.lead_id))
      .map(mapLeadSignal),
    contactCandidates: (contactsResult.data ?? [])
      .filter((row) => leadIds.has(row.lead_id))
      .map(mapContactCandidate),
    messageDrafts: (draftsResult.data ?? []).map(mapDraft),
    gmailConnections: (gmailResult.data ?? []).map(mapGmailConnection),
    outreachSequences: (sequencesResult.data ?? []).map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      campaignId: row.campaign_id,
      leadId: row.lead_id,
      draftId: row.draft_id,
      status: row.status,
      createdAt: row.created_at
    })),
    scheduledSends: (sendsResult.data ?? []).map(mapScheduledSend),
    sendAttempts: (attemptsResult.data ?? [])
      .filter((row) => scheduledSendIds.has(row.scheduled_send_id))
      .map(mapSendAttempt),
    replyEvents: (replies.data ?? []).map(mapReplyEvent),
    suppressionEntries: (suppressionResult.data ?? []).map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      campaignId: row.campaign_id ?? undefined,
      type: row.type,
      value: row.value,
      reason: row.reason,
      createdAt: row.created_at
    })),
    auditEvents: (auditResult.data ?? []).map(mapAuditEvent)
  };
}

export async function bootstrapWorkspaceForUser(params: {
  authUserId: string;
  email: string;
  name: string;
}) {
  const admin = requireAdminClient();

  const { data: existing } = await admin
    .from("members")
    .select("id, workspace_id")
    .eq("auth_user_id", params.authUserId)
    .maybeSingle();

  if (existing) {
    return existing.workspace_id;
  }

  const seed = await readSeedWorkspaceState();
  const timestamp = now();
  const workspaceId = randomUUID();
  const memberId = randomUUID();
  const campaignId = randomUUID();
  const gmailId = randomUUID();

  const workspaceName = `${params.name.split(" ")[0] || "LeadPilot"} Workspace`;

  const { error: workspaceError } = await admin.from("workspaces").insert({
    id: workspaceId,
    name: workspaceName,
    timezone: seed.workspace.timezone,
    created_at: timestamp
  });

  if (workspaceError) {
    throw new Error(workspaceError.message);
  }

  const { error: memberError } = await admin.from("members").insert({
    id: memberId,
    workspace_id: workspaceId,
    auth_user_id: params.authUserId,
    name: params.name,
    email: params.email,
    role: "admin",
    created_at: timestamp
  });

  if (memberError) {
    throw new Error(memberError.message);
  }

  const seedCampaign = seed.campaigns[0];
  if (seedCampaign) {
    const { error: campaignError } = await admin.from("campaigns").insert({
      id: campaignId,
      workspace_id: workspaceId,
      owner_member_id: memberId,
      name: seedCampaign.name,
      offer: seedCampaign.offer,
      geography: seedCampaign.geography,
      icp_summary: seedCampaign.icpSummary,
      keywords: seedCampaign.keywords,
      negative_keywords: seedCampaign.negativeKeywords,
      person_signals: seedCampaign.personSignals,
      company_signals: seedCampaign.companySignals,
      post_signals: seedCampaign.postSignals,
      messaging_strategy: seedCampaign.messagingStrategy,
      discovery_mode: seedCampaign.discoveryMode,
      approval_state: seedCampaign.approvalState,
      send_policy: seedCampaign.sendPolicy,
      created_at: timestamp,
      updated_at: timestamp
    });

    if (campaignError) {
      throw new Error(campaignError.message);
    }
  }

  const { error: gmailError } = await admin.from("gmail_connections").insert({
    id: gmailId,
    workspace_id: workspaceId,
    member_id: memberId,
    email: params.email,
    status: "attention_required",
    scopes: ["gmail.send", "gmail.readonly"]
  });

  if (gmailError) {
    throw new Error(gmailError.message);
  }

  await admin.from("audit_events").insert({
    id: randomUUID(),
    workspace_id: workspaceId,
    actor_member_id: memberId,
    event_type: "workspace.bootstrapped",
    detail: "Workspace, starter campaign, and Gmail placeholder created.",
    created_at: timestamp
  });

  return workspaceId;
}

export async function createCampaign(actor: ActorContext, input: CampaignInput) {
  const admin = requireAdminClient();
  const timestamp = now();
  const campaign: Campaign = {
    id: randomUUID(),
    workspaceId: actor.workspaceId,
    ownerMemberId: actor.memberId,
    name: input.name,
    offer: input.offer,
    geography: input.geography,
    icpSummary: input.icpSummary,
    keywords: input.keywords,
    negativeKeywords: input.negativeKeywords,
    personSignals: input.personSignals,
    companySignals: input.companySignals,
    postSignals: input.postSignals,
    messagingStrategy: input.messagingStrategy,
    discoveryMode: "operator_review",
    approvalState: "draft",
    sendPolicy: input.sendPolicy,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  const { error } = await admin.from("campaigns").insert({
    id: campaign.id,
    workspace_id: campaign.workspaceId,
    owner_member_id: campaign.ownerMemberId,
    name: campaign.name,
    offer: campaign.offer,
    geography: campaign.geography,
    icp_summary: campaign.icpSummary,
    keywords: campaign.keywords,
    negative_keywords: campaign.negativeKeywords,
    person_signals: campaign.personSignals,
    company_signals: campaign.companySignals,
    post_signals: campaign.postSignals,
    messaging_strategy: campaign.messagingStrategy,
    discovery_mode: campaign.discoveryMode,
    approval_state: campaign.approvalState,
    send_policy: campaign.sendPolicy,
    created_at: timestamp,
    updated_at: timestamp
  });

  if (error) {
    throw new Error(error.message);
  }

  await appendAuditEvent(actor, {
    campaignId: campaign.id,
    actorMemberId: actor.memberId,
    eventType: "campaign.created",
    detail: `Campaign "${campaign.name}" created.`
  });

  return campaign;
}

export async function insertDiscoveryRun(
  actor: ActorContext,
  run: DiscoveryRun,
  candidates: DiscoveryCandidate[]
) {
  const admin = requireAdminClient();

  const { error: runError } = await admin.from("discovery_runs").insert({
    id: run.id,
    workspace_id: actor.workspaceId,
    campaign_id: run.campaignId,
    status: run.status,
    source: run.source,
    search_query: run.searchQuery,
    summary: run.summary,
    created_at: run.createdAt,
    updated_at: run.updatedAt
  });

  if (runError) {
    throw new Error(runError.message);
  }

  const { error: candidatesError } = await admin.from("discovery_candidates").insert(
    candidates.map((candidate) => ({
      id: candidate.id,
      workspace_id: actor.workspaceId,
      campaign_id: candidate.campaignId,
      discovery_run_id: candidate.discoveryRunId,
      full_name: candidate.fullName,
      title: candidate.title,
      company: candidate.company,
      location: candidate.location,
      linkedin_profile_url: candidate.linkedinProfileUrl,
      company_website: candidate.companyWebsite,
      source_post_url: candidate.sourcePostUrl,
      post_snippet: candidate.postSnippet,
      confidence: candidate.confidence,
      summary: candidate.summary,
      person_signals: candidate.personSignals,
      company_signals: candidate.companySignals,
      post_signals: candidate.postSignals,
      public_contact_hints: candidate.publicContactHints,
      status: candidate.status,
      created_at: candidate.createdAt,
      updated_at: candidate.updatedAt
    }))
  );

  if (candidatesError) {
    throw new Error(candidatesError.message);
  }

  await appendAuditEvent(actor, {
    campaignId: run.campaignId,
    actorMemberId: actor.memberId,
    eventType: "discovery.run_created",
    detail: `Discovery run created with ${candidates.length} candidates.`
  });
}

export async function updateDiscoveryCandidate(
  actor: ActorContext,
  candidateId: string,
  status: DiscoveryCandidate["status"]
) {
  const admin = requireAdminClient();
  const updatedAt = now();
  const { data, error } = await admin
    .from("discovery_candidates")
    .update({
      status,
      updated_at: updatedAt
    })
    .eq("id", candidateId)
    .eq("workspace_id", actor.workspaceId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Discovery candidate not found.");
  }

  return mapDiscoveryCandidate(data);
}

export async function approveCandidateToLead(actor: ActorContext, candidateId: string) {
  const admin = requireAdminClient();
  const candidate = await updateDiscoveryCandidate(actor, candidateId, "approved");
  const dedupeKey = dedupeKeyForLead(candidate);

  const { data: existingLeadRows } = await admin
    .from("leads")
    .select("*")
    .eq("workspace_id", actor.workspaceId)
    .or(
      `dedupe_key.eq.${dedupeKey},normalized_linkedin_profile_url.eq.${normalizeLinkedInUrl(candidate.linkedinProfileUrl)}`
    )
    .limit(1);

  const existingLead = existingLeadRows?.[0] ? mapLead(existingLeadRows[0]) : null;

  if (existingLead) {
    await appendAuditEvent(actor, {
      campaignId: candidate.campaignId,
      leadId: existingLead.id,
      actorMemberId: actor.memberId,
      eventType: "lead.merge_detected",
      detail: `Candidate ${candidate.fullName} matched existing lead ${existingLead.fullName}.`
    });
    return existingLead;
  }

  const leadId = randomUUID();
  const createdAt = now();
  const lead: Lead = {
    id: leadId,
    workspaceId: actor.workspaceId,
    campaignId: candidate.campaignId,
    fullName: candidate.fullName,
    title: candidate.title,
    company: candidate.company,
    location: candidate.location,
    linkedinProfileUrl: candidate.linkedinProfileUrl,
    normalizedLinkedinProfileUrl: normalizeLinkedInUrl(candidate.linkedinProfileUrl),
    companyWebsite: candidate.companyWebsite,
    sourcePostUrl: candidate.sourcePostUrl,
    fitScore: candidate.confidence,
    status: "approved",
    chosenContactMethod: candidate.publicContactHints.length ? "email" : "none",
    notes: candidate.summary,
    dedupeKey,
    createdAt,
    updatedAt: createdAt
  };

  const leadSignals: LeadSignal[] = [
    ...candidate.personSignals.map((signal) => ({
      id: randomUUID(),
      leadId,
      type: "person" as const,
      label: signal,
      evidence: `${candidate.fullName} matched person signal "${signal}".`,
      sourceUrl: candidate.linkedinProfileUrl,
      confidence: candidate.confidence
    })),
    ...candidate.companySignals.map((signal) => ({
      id: randomUUID(),
      leadId,
      type: "company" as const,
      label: signal,
      evidence: `${candidate.company} matched company signal "${signal}".`,
      sourceUrl: candidate.companyWebsite,
      confidence: candidate.confidence
    })),
    ...candidate.postSignals.map((signal) => ({
      id: randomUUID(),
      leadId,
      type: "post" as const,
      label: signal,
      evidence: candidate.postSnippet,
      sourceUrl: candidate.sourcePostUrl,
      confidence: candidate.confidence
    }))
  ];

  const contacts: ContactCandidate[] = candidate.publicContactHints.length
    ? candidate.publicContactHints.map((hint, index) => ({
        id: randomUUID(),
        leadId,
        method: "email",
        value: hint,
        source: index === 0 ? candidate.companyWebsite : "public web hint",
        confidence: Math.max(candidate.confidence - 5, 50),
        verificationStatus: index === 0 ? "verified" : "public_hint",
        selectedForSend: index === 0
      }))
    : [
        {
          id: randomUUID(),
          leadId,
          method: "linkedin_dm",
          value: candidate.linkedinProfileUrl,
          source: "linkedin public profile",
          confidence: candidate.confidence,
          verificationStatus: "needs_review",
          selectedForSend: true
        }
      ];

  const { error: leadError } = await admin.from("leads").insert({
    id: lead.id,
    workspace_id: lead.workspaceId,
    campaign_id: lead.campaignId,
    full_name: lead.fullName,
    title: lead.title,
    company: lead.company,
    location: lead.location,
    linkedin_profile_url: lead.linkedinProfileUrl,
    normalized_linkedin_profile_url: lead.normalizedLinkedinProfileUrl,
    company_website: lead.companyWebsite,
    source_post_url: lead.sourcePostUrl,
    fit_score: lead.fitScore,
    status: lead.status,
    chosen_contact_method: lead.chosenContactMethod,
    notes: lead.notes,
    dedupe_key: lead.dedupeKey,
    created_at: lead.createdAt,
    updated_at: lead.updatedAt
  });

  if (leadError) {
    throw new Error(leadError.message);
  }

  const { error: signalError } = await admin.from("lead_signals").insert(
    leadSignals.map((signal) => ({
      id: signal.id,
      lead_id: signal.leadId,
      type: signal.type,
      label: signal.label,
      evidence: signal.evidence,
      source_url: signal.sourceUrl,
      confidence: signal.confidence
    }))
  );

  if (signalError) {
    throw new Error(signalError.message);
  }

  const { error: contactError } = await admin.from("contact_candidates").insert(
    contacts.map((contact) => ({
      id: contact.id,
      lead_id: contact.leadId,
      method: contact.method,
      value: contact.value,
      source: contact.source,
      confidence: contact.confidence,
      verification_status: contact.verificationStatus,
      selected_for_send: contact.selectedForSend
    }))
  );

  if (contactError) {
    throw new Error(contactError.message);
  }

  await appendAuditEvent(actor, {
    campaignId: candidate.campaignId,
    leadId,
    actorMemberId: actor.memberId,
    eventType: "lead.created_from_review",
    detail: `Approved discovery candidate ${candidate.fullName} into a lead.`
  });

  return lead;
}

export async function rejectCandidate(actor: ActorContext, candidateId: string) {
  const candidate = await updateDiscoveryCandidate(actor, candidateId, "rejected");
  await appendAuditEvent(actor, {
    campaignId: candidate.campaignId,
    actorMemberId: actor.memberId,
    eventType: "candidate.rejected",
    detail: `Rejected discovery candidate ${candidate.fullName}.`
  });
}

export async function saveDraft(actor: ActorContext, draft: MessageDraft) {
  const admin = requireAdminClient();
  const { data: existing } = await admin
    .from("message_drafts")
    .select("id")
    .eq("lead_id", draft.leadId)
    .eq("version", draft.version)
    .maybeSingle();

  const payload = {
    id: draft.id,
    workspace_id: actor.workspaceId,
    campaign_id: draft.campaignId,
    lead_id: draft.leadId,
    version: draft.version,
    recommended_channel: draft.recommendedChannel,
    recommended_contact_id: draft.recommendedContactId ?? null,
    personalization_brief: draft.personalizationBrief,
    subject_line: draft.subjectLine,
    email_body: draft.emailBody,
    follow_up_1: draft.followUp1,
    follow_up_2: draft.followUp2,
    linkedin_dm_draft: draft.linkedinDmDraft ?? null,
    status: draft.status,
    generated_at: draft.generatedAt,
    approved_at: draft.approvedAt ?? null
  };

  const mutation = existing
    ? admin.from("message_drafts").update(payload).eq("id", existing.id)
    : admin.from("message_drafts").insert(payload);

  const { error } = await mutation;

  if (error) {
    throw new Error(error.message);
  }

  await admin
    .from("leads")
    .update({
      status: "drafted",
      updated_at: now()
    })
    .eq("id", draft.leadId)
    .eq("workspace_id", actor.workspaceId);

  await appendAuditEvent(actor, {
    campaignId: draft.campaignId,
    leadId: draft.leadId,
    actorMemberId: actor.memberId,
    eventType: "draft.generated",
    detail: `Generated outreach draft v${draft.version}.`
  });
}

export async function updateCampaignApproval(
  actor: ActorContext,
  campaignId: string,
  approvalState: ApprovalState
) {
  const admin = requireAdminClient();
  const timestamp = now();
  const payload: Record<string, unknown> = {
    approval_state: approvalState,
    updated_at: timestamp
  };

  if (approvalState === "sample_approved") {
    payload.sample_approved_at = timestamp;
    payload.sample_approved_by = actor.memberId;
  }

  const { data, error } = await admin
    .from("campaigns")
    .update(payload)
    .eq("id", campaignId)
    .eq("workspace_id", actor.workspaceId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Campaign not found.");
  }

  if (approvalState === "sample_approved") {
    await admin
      .from("message_drafts")
      .update({
        status: "approved_sample",
        approved_at: timestamp
      })
      .eq("campaign_id", campaignId)
      .eq("workspace_id", actor.workspaceId);
  }

  await appendAuditEvent(actor, {
    campaignId,
    actorMemberId: actor.memberId,
    eventType: "campaign.approval_updated",
    detail: `Campaign moved to ${approvalState}.`
  });

  return mapCampaign(data);
}

export async function queueScheduledSend(
  actor: ActorContext,
  scheduledSend: ScheduledSend,
  sequenceStatus: "queued" | "active"
) {
  const admin = requireAdminClient();
  const { error: sendError } = await admin.from("scheduled_sends").insert({
    id: scheduledSend.id,
    workspace_id: actor.workspaceId,
    campaign_id: scheduledSend.campaignId,
    lead_id: scheduledSend.leadId,
    draft_id: scheduledSend.draftId,
    contact_candidate_id: scheduledSend.contactCandidateId,
    planned_for: scheduledSend.plannedFor,
    status: scheduledSend.status,
    provider: scheduledSend.provider,
    provider_message_id: scheduledSend.providerMessageId ?? null,
    provider_thread_id: scheduledSend.providerThreadId ?? null
  });

  if (sendError) {
    throw new Error(sendError.message);
  }

  await admin.from("outreach_sequences").insert({
    id: randomUUID(),
    workspace_id: actor.workspaceId,
    campaign_id: scheduledSend.campaignId,
    lead_id: scheduledSend.leadId,
    draft_id: scheduledSend.draftId,
    status: sequenceStatus,
    created_at: now()
  });

  await admin
    .from("leads")
    .update({
      status: "scheduled",
      updated_at: now()
    })
    .eq("id", scheduledSend.leadId)
    .eq("workspace_id", actor.workspaceId);
}

export async function recordSendAttempt(
  actor: ActorContext,
  send: ScheduledSend,
  status: SendAttempt["status"],
  errorReason?: string
) {
  const admin = requireAdminClient();

  await admin
    .from("scheduled_sends")
    .update({
      status: status === "success" ? "sent" : "blocked",
      provider_message_id: send.providerMessageId ?? null,
      provider_thread_id: send.providerThreadId ?? null
    })
    .eq("id", send.id)
    .eq("workspace_id", actor.workspaceId);

  await admin
    .from("leads")
    .update({
      status: status === "success" ? "sent" : "blocked",
      updated_at: now()
    })
    .eq("id", send.leadId)
    .eq("workspace_id", actor.workspaceId);

  await admin
    .from("message_drafts")
    .update({
      status: status === "success" ? "sent" : "blocked"
    })
    .eq("id", send.draftId)
    .eq("workspace_id", actor.workspaceId);

  await admin.from("send_attempts").insert({
    id: randomUUID(),
    scheduled_send_id: send.id,
    attempted_at: now(),
    status,
    error_reason: errorReason ?? null
  });
}

export async function recordReply(actor: ActorContext, event: ReplyEvent) {
  const admin = requireAdminClient();

  await admin.from("reply_events").insert({
    id: event.id,
    lead_id: event.leadId,
    campaign_id: event.campaignId,
    thread_id: event.threadId,
    event_type: event.eventType,
    created_at: event.createdAt
  });

  await admin
    .from("leads")
    .update({
      status: event.eventType === "reply" ? "replied" : "blocked",
      updated_at: now()
    })
    .eq("id", event.leadId)
    .eq("workspace_id", actor.workspaceId);

  if (event.eventType === "opt_out") {
    await admin.from("suppression_entries").insert({
      id: randomUUID(),
      workspace_id: actor.workspaceId,
      campaign_id: event.campaignId,
      type: "person",
      value: event.leadId,
      reason: "Opted out after outreach.",
      created_at: now()
    });
  }
}

export async function updateGmailConnection(
  actor: ActorContext,
  memberId: string,
  status: GmailConnection["status"]
) {
  const admin = requireAdminClient();
  const { data, error } = await admin
    .from("gmail_connections")
    .update({
      status,
      last_synced_at: now()
    })
    .eq("member_id", memberId)
    .eq("workspace_id", actor.workspaceId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Gmail connection not found.");
  }

  return mapGmailConnection(data);
}

export async function getGmailConnectionForMember(actor: ActorContext) {
  const admin = requireAdminClient();
  const { data, error } = await admin
    .from("gmail_connections")
    .select("*")
    .eq("member_id", actor.memberId)
    .eq("workspace_id", actor.workspaceId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Gmail connection not found.");
  }

  return {
    ...mapGmailConnection(data),
    accessToken: rowOptionalString(data, "access_token"),
    refreshToken: rowOptionalString(data, "refresh_token")
  };
}

export async function storeGmailOAuthTokens(
  actor: ActorContext,
  input: {
    email: string;
    scopes: string[];
    providerAccountId: string;
    accessToken: string;
    refreshToken?: string;
    tokenExpiresAt: string;
  }
) {
  const admin = requireAdminClient();
  const { data, error } = await admin
    .from("gmail_connections")
    .update({
      email: input.email,
      status: "connected",
      scopes: input.scopes,
      provider_account_id: input.providerAccountId,
      access_token: input.accessToken,
      refresh_token: input.refreshToken ?? undefined,
      token_expiry: input.tokenExpiresAt,
      last_synced_at: now()
    })
    .eq("member_id", actor.memberId)
    .eq("workspace_id", actor.workspaceId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error("Unable to persist Gmail OAuth tokens.");
  }

  return mapGmailConnection(data);
}

export async function refreshStoredGmailAccessToken(
  actor: ActorContext,
  accessToken: string,
  tokenExpiresAt: string
) {
  const admin = requireAdminClient();
  const { error } = await admin
    .from("gmail_connections")
    .update({
      access_token: accessToken,
      token_expiry: tokenExpiresAt,
      status: "connected",
      last_synced_at: now()
    })
    .eq("member_id", actor.memberId)
    .eq("workspace_id", actor.workspaceId);

  if (error) {
    throw new Error("Unable to refresh stored Gmail token.");
  }
}

export async function updateGmailHistoryId(
  actor: ActorContext,
  historyId: string
) {
  const admin = requireAdminClient();
  const { error } = await admin
    .from("gmail_connections")
    .update({
      history_id: historyId,
      last_synced_at: now()
    })
    .eq("member_id", actor.memberId)
    .eq("workspace_id", actor.workspaceId);

  if (error) {
    throw new Error("Unable to update Gmail history id.");
  }
}

export async function appendAuditEvent(
  actor: Pick<ActorContext, "workspaceId">,
  event: Omit<AuditEvent, "id" | "workspaceId" | "createdAt">
) {
  const admin = requireAdminClient();
  const payload = {
    id: randomUUID(),
    workspace_id: actor.workspaceId,
    campaign_id: event.campaignId ?? null,
    lead_id: event.leadId ?? null,
    actor_member_id: event.actorMemberId ?? null,
    event_type: event.eventType,
    detail: event.detail,
    created_at: now()
  };

  const { error } = await admin.from("audit_events").insert(payload);
  if (error) {
    throw new Error(error.message);
  }
}

export async function getWorkspaceBootstrapStatus(authUserId: string) {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      hasWorkspace: false
    };
  }

  const admin = requireAdminClient();
  const { data: member } = await admin
    .from("members")
    .select("workspace_id")
    .eq("auth_user_id", authUserId)
    .maybeSingle();

  return {
    configured: true,
    hasWorkspace: Boolean(member?.workspace_id)
  };
}
