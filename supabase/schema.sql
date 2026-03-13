create table if not exists workspaces (
  id text primary key,
  name text not null,
  timezone text not null,
  created_at timestamptz not null default now()
);

create table if not exists members (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  auth_user_id uuid not null unique,
  name text not null,
  email text not null,
  role text not null,
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  owner_member_id text not null references members(id),
  name text not null,
  offer text not null,
  geography text not null,
  icp_summary text not null,
  keywords jsonb not null default '[]'::jsonb,
  negative_keywords jsonb not null default '[]'::jsonb,
  person_signals jsonb not null default '[]'::jsonb,
  company_signals jsonb not null default '[]'::jsonb,
  post_signals jsonb not null default '[]'::jsonb,
  messaging_strategy text not null,
  discovery_mode text not null,
  approval_state text not null,
  send_policy jsonb not null,
  sample_approved_by text,
  sample_approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists discovery_runs (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  status text not null,
  source text not null,
  search_query text not null,
  summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists discovery_candidates (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  discovery_run_id text not null references discovery_runs(id) on delete cascade,
  full_name text not null,
  title text not null,
  company text not null,
  location text not null,
  linkedin_profile_url text not null,
  company_website text not null,
  source_post_url text not null,
  post_snippet text not null,
  confidence integer not null,
  summary text not null,
  person_signals jsonb not null default '[]'::jsonb,
  company_signals jsonb not null default '[]'::jsonb,
  post_signals jsonb not null default '[]'::jsonb,
  public_contact_hints jsonb not null default '[]'::jsonb,
  status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists leads (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  full_name text not null,
  title text not null,
  company text not null,
  location text not null,
  linkedin_profile_url text not null,
  normalized_linkedin_profile_url text not null,
  company_website text not null,
  source_post_url text not null,
  fit_score integer not null,
  status text not null,
  chosen_contact_method text not null,
  notes text not null,
  dedupe_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists lead_signals (
  id text primary key,
  lead_id text not null references leads(id) on delete cascade,
  type text not null,
  label text not null,
  evidence text not null,
  source_url text not null,
  confidence integer not null
);

create table if not exists contact_candidates (
  id text primary key,
  lead_id text not null references leads(id) on delete cascade,
  method text not null,
  value text not null,
  source text not null,
  confidence integer not null,
  verification_status text not null,
  selected_for_send boolean not null default false
);

create table if not exists message_drafts (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  lead_id text not null references leads(id) on delete cascade,
  version integer not null,
  recommended_channel text not null,
  recommended_contact_id text,
  personalization_brief text not null,
  subject_line text not null,
  email_body text not null,
  follow_up_1 text not null,
  follow_up_2 text not null,
  linkedin_dm_draft text,
  status text not null,
  generated_at timestamptz not null default now(),
  approved_at timestamptz
);

create table if not exists gmail_connections (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  member_id text not null references members(id) on delete cascade,
  email text not null,
  status text not null,
  scopes jsonb not null default '[]'::jsonb,
  last_synced_at timestamptz,
  provider_account_id text,
  access_token text,
  refresh_token text,
  token_expiry timestamptz,
  history_id text
);

create table if not exists outreach_sequences (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  lead_id text not null references leads(id) on delete cascade,
  draft_id text not null references message_drafts(id) on delete cascade,
  status text not null,
  created_at timestamptz not null default now()
);

create table if not exists scheduled_sends (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  lead_id text not null references leads(id) on delete cascade,
  draft_id text not null references message_drafts(id) on delete cascade,
  contact_candidate_id text not null references contact_candidates(id) on delete cascade,
  planned_for timestamptz not null,
  status text not null,
  provider text not null,
  provider_message_id text,
  provider_thread_id text
);

create table if not exists send_attempts (
  id text primary key,
  scheduled_send_id text not null references scheduled_sends(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  status text not null,
  error_reason text
);

create table if not exists reply_events (
  id text primary key,
  lead_id text not null references leads(id) on delete cascade,
  campaign_id text not null references campaigns(id) on delete cascade,
  thread_id text not null,
  event_type text not null,
  created_at timestamptz not null default now()
);

create table if not exists suppression_entries (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text references campaigns(id) on delete cascade,
  type text not null,
  value text not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists audit_events (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  campaign_id text references campaigns(id) on delete cascade,
  lead_id text references leads(id) on delete cascade,
  actor_member_id text references members(id) on delete set null,
  event_type text not null,
  detail text not null,
  created_at timestamptz not null default now()
);
