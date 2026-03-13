# LeadPilot

LeadPilot is a Next.js workspace for AI-assisted lead discovery, evidence-based outreach drafting, and controlled send orchestration.

## What changed in this version

- campaign builder for ICP, post signals, exclusions, and send policy
- operator-reviewed discovery queue for LinkedIn-style candidate intake
- evidence-backed lead records with public-web contact candidates
- Gemini-powered drafting tied to stored lead and post evidence
- Gmail-oriented send scheduler, reply sync, suppression, and audit trail
- Supabase-backed persistence with single-operator auth

## Architecture

The app now models the workflow around:

- `workspace`, `member`
- `campaign`, `discovery_run`, `discovery_candidate`
- `lead`, `lead_signal`, `contact_candidate`
- `message_draft`
- `outreach_sequence`, `scheduled_send`, `send_attempt`, `reply_event`
- `gmail_connection`, `suppression_entry`, `audit_event`

The app now expects Supabase for both auth and durable data. The seed data in [data/workspace-state.json](/Users/hitensaxena/Emailer/data/workspace-state.json) is only used to bootstrap a fresh workspace after the first sign-in.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env vars:

```bash
cp .env.example .env.local
```

3. Add the required credentials:

- Gemini API key for live drafting/discovery generation
- Supabase URL, anon key, and service role key for auth + database access
- Google OAuth credentials for future Gmail API wiring

4. Run the schema in your Supabase project:

```sql
-- paste supabase/schema.sql into the SQL editor and run it
```

Or, if you use the Supabase CLI, run the migration in:

```bash
supabase db push
```

5. Bootstrap the operator account and starter workspace:

```bash
npm run supabase:bootstrap -- --email developerhiten@gmail.com --password 'your-strong-password' --name 'Hiten Saxena'
```

6. Start the app:

```bash
npm run dev
```

7. Open [http://localhost:3000](http://localhost:3000)
8. Sign into the seeded operator account on `/login`

## API surfaces

- `POST /api/discovery/run`
- `POST /api/discovery/review`
- `POST /api/drafts/generate`
- `POST /api/campaigns/approve`
- `POST /api/outreach/scheduler`

These routes are now session-protected and workspace-scoped.

## Notes

- The Gmail connection and send engine are still mocked in this build so the workflow can be exercised safely while auth/data are real.
- Discovery still uses an operator-reviewed agent pattern. Candidate generation is Gemini/fallback-driven and not unattended LinkedIn crawling.
- The bootstrap script creates or reuses the operator auth user, then ensures the workspace, member record, starter campaign, Gmail placeholder, and audit event exist in Supabase.
