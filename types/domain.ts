export type Timestamp = string;

export type Workspace = {
  id: string;
  name: string;
  timezone: string;
  createdAt: Timestamp;
};

export type MemberRole = "admin" | "operator";

export type Member = {
  id: string;
  workspaceId: string;
  authUserId: string;
  name: string;
  email: string;
  role: MemberRole;
  createdAt: Timestamp;
};

export type SendPolicy = {
  dailyCap: number;
  hourlyCap: number;
  minDelayMinutes: number;
  allowedWindowStart: string;
  allowedWindowEnd: string;
  stopOnReply: boolean;
  bounceRateThreshold: number;
};

export type ApprovalState =
  | "draft"
  | "sample_approved"
  | "active"
  | "paused"
  | "emergency_stopped";

export type Campaign = {
  id: string;
  workspaceId: string;
  ownerMemberId: string;
  name: string;
  offer: string;
  geography: string;
  icpSummary: string;
  keywords: string[];
  negativeKeywords: string[];
  personSignals: string[];
  companySignals: string[];
  postSignals: string[];
  messagingStrategy: string;
  discoveryMode: "operator_review";
  approvalState: ApprovalState;
  sendPolicy: SendPolicy;
  sampleApprovedBy?: string;
  sampleApprovedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type DiscoveryRunStatus = "queued" | "review_required" | "completed";

export type DiscoveryRun = {
  id: string;
  workspaceId: string;
  campaignId: string;
  status: DiscoveryRunStatus;
  source: "browser_agent";
  searchQuery: string;
  summary: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type DiscoveryCandidateStatus = "pending" | "approved" | "rejected";

export type DiscoveryCandidate = {
  id: string;
  workspaceId: string;
  campaignId: string;
  discoveryRunId: string;
  fullName: string;
  title: string;
  company: string;
  location: string;
  linkedinProfileUrl: string;
  companyWebsite: string;
  sourcePostUrl: string;
  postSnippet: string;
  confidence: number;
  summary: string;
  personSignals: string[];
  companySignals: string[];
  postSignals: string[];
  publicContactHints: string[];
  status: DiscoveryCandidateStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type LeadStatus =
  | "candidate"
  | "approved"
  | "drafted"
  | "scheduled"
  | "sent"
  | "replied"
  | "blocked"
  | "rejected";

export type Lead = {
  id: string;
  workspaceId: string;
  campaignId: string;
  fullName: string;
  title: string;
  company: string;
  location: string;
  linkedinProfileUrl: string;
  normalizedLinkedinProfileUrl: string;
  companyWebsite: string;
  sourcePostUrl: string;
  fitScore: number;
  status: LeadStatus;
  chosenContactMethod: "email" | "linkedin_dm" | "none";
  notes: string;
  dedupeKey: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type LeadSignalType = "post" | "person" | "company" | "enrichment";

export type LeadSignal = {
  id: string;
  leadId: string;
  type: LeadSignalType;
  label: string;
  evidence: string;
  sourceUrl: string;
  confidence: number;
};

export type ContactMethod = "email" | "linkedin_dm";

export type ContactCandidate = {
  id: string;
  leadId: string;
  method: ContactMethod;
  value: string;
  source: string;
  confidence: number;
  verificationStatus: "public_hint" | "verified" | "needs_review";
  selectedForSend: boolean;
};

export type DraftStatus =
  | "generated"
  | "reviewed"
  | "approved_sample"
  | "scheduled"
  | "sent"
  | "blocked";

export type MessageDraft = {
  id: string;
  workspaceId: string;
  campaignId: string;
  leadId: string;
  version: number;
  recommendedChannel: "email" | "linkedin_dm";
  recommendedContactId?: string;
  personalizationBrief: string;
  subjectLine: string;
  emailBody: string;
  followUp1: string;
  followUp2: string;
  linkedinDmDraft?: string;
  status: DraftStatus;
  generatedAt: Timestamp;
  approvedAt?: Timestamp;
};

export type GmailConnection = {
  id: string;
  workspaceId: string;
  memberId: string;
  email: string;
  status: "connected" | "attention_required" | "error";
  scopes: string[];
  lastSyncedAt?: Timestamp;
  providerAccountId?: string;
  tokenExpiresAt?: Timestamp;
  hasRefreshToken: boolean;
  historyId?: string;
};

export type OutreachSequence = {
  id: string;
  workspaceId: string;
  campaignId: string;
  leadId: string;
  draftId: string;
  status: "queued" | "active" | "paused" | "completed" | "stopped";
  createdAt: Timestamp;
};

export type ScheduledSendStatus = "queued" | "sent" | "skipped" | "blocked";

export type ScheduledSend = {
  id: string;
  workspaceId: string;
  campaignId: string;
  leadId: string;
  draftId: string;
  contactCandidateId: string;
  plannedFor: Timestamp;
  status: ScheduledSendStatus;
  provider: "gmail";
  providerMessageId?: string;
  providerThreadId?: string;
};

export type SendAttempt = {
  id: string;
  scheduledSendId: string;
  attemptedAt: Timestamp;
  status: "success" | "error";
  errorReason?: string;
};

export type ReplyEvent = {
  id: string;
  leadId: string;
  campaignId: string;
  threadId: string;
  eventType: "reply" | "bounce" | "opt_out";
  createdAt: Timestamp;
};

export type SuppressionEntry = {
  id: string;
  workspaceId: string;
  campaignId?: string;
  type: "email" | "domain" | "person" | "company";
  value: string;
  reason: string;
  createdAt: Timestamp;
};

export type AuditEvent = {
  id: string;
  workspaceId: string;
  campaignId?: string;
  leadId?: string;
  actorMemberId?: string;
  eventType: string;
  detail: string;
  createdAt: Timestamp;
};

export type WorkspaceState = {
  workspace: Workspace;
  members: Member[];
  campaigns: Campaign[];
  discoveryRuns: DiscoveryRun[];
  discoveryCandidates: DiscoveryCandidate[];
  leads: Lead[];
  leadSignals: LeadSignal[];
  contactCandidates: ContactCandidate[];
  messageDrafts: MessageDraft[];
  gmailConnections: GmailConnection[];
  outreachSequences: OutreachSequence[];
  scheduledSends: ScheduledSend[];
  sendAttempts: SendAttempt[];
  replyEvents: ReplyEvent[];
  suppressionEntries: SuppressionEntry[];
  auditEvents: AuditEvent[];
};

export type CampaignInput = {
  name: string;
  offer: string;
  geography: string;
  icpSummary: string;
  keywords: string[];
  negativeKeywords: string[];
  personSignals: string[];
  companySignals: string[];
  postSignals: string[];
  messagingStrategy: string;
  sendPolicy: SendPolicy;
};

export type ActorContext = {
  authUserId: string;
  email: string;
  memberId: string;
  workspaceId: string;
};

export type AppDataSource = "supabase" | "seed";
