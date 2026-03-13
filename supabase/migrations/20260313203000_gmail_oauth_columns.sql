alter table gmail_connections
  add column if not exists provider_account_id text,
  add column if not exists access_token text,
  add column if not exists refresh_token text,
  add column if not exists token_expiry timestamptz,
  add column if not exists history_id text;

alter table scheduled_sends
  add column if not exists provider_thread_id text;
