# LeadPilot

LeadPilot is a Next.js starter for Gemini-assisted lead research and outreach workflows. It is designed as a foundation you can extend into a fuller sales workspace:

- define your market and ideal customer profile
- generate prospect suggestions with Gemini
- save leads locally
- draft personalized outreach messages for review

## Important note

This starter does **not** log into LinkedIn, scrape LinkedIn pages, or automate actions on a personal LinkedIn account. Instead, it creates a clean application boundary where you can later plug in compliant data sources, imports, enrichment services, and human-reviewed sending flows.

## Tech stack

- Next.js App Router
- TypeScript
- File-backed JSON storage for local prototyping
- Gemini REST API integration via `fetch`

## Project structure

```text
app/
  actions.ts            Server actions for lead generation and drafting
  page.tsx              Main dashboard
components/
  find-leads-form.tsx   Lead search brief form
  lead-card.tsx         Lead review and drafting card
lib/
  file-db.ts            JSON file helpers
  gemini.ts             Gemini API client
  leads.ts              Lead persistence helpers
data/
  leads.json            Local prototype data store
```

## Setup

1. Install Node.js 20 or newer.
2. Install dependencies:

```bash
npm install
```

3. Copy the environment template:

```bash
cp .env.example .env.local
```

4. Add your Gemini API key to `.env.local`.
5. Start the development server:

```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000).

## Environment variables

```bash
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
```

## Suggested next steps

- add authentication
- switch from JSON file storage to PostgreSQL or SQLite
- add CSV import for exported lead lists
- add human approval before any outbound sending
- connect a compliant email provider or CRM for outreach logging
