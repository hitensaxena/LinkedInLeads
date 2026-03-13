import type { Lead, LeadSearchInput, OutreachDraftInput } from "@/types/leads";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const defaultModel = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

function readApiKey() {
  const key = process.env.GEMINI_API_KEY;

  if (!key) {
    throw new Error("Missing GEMINI_API_KEY. Add it to your .env.local file.");
  }

  return key;
}

async function callGemini<T>(prompt: string): Promise<T> {
  const apiKey = readApiKey();
  const response = await fetch(
    `${GEMINI_URL}/${defaultModel}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json"
        }
      }),
      cache: "no-store"
    }
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${details}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  return JSON.parse(text) as T;
}

type LeadResearchResponse = {
  leads: Array<Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">>;
};

type DraftResponse = {
  subject: string;
  message: string;
};

export async function researchLeads(input: LeadSearchInput) {
  const prompt = `
You are helping with compliant B2B lead research.

Important constraints:
- Do not claim to have logged into LinkedIn or scraped private data.
- Only produce likely lead candidates based on public profile-style information.
- Use realistic data, but if you are unsure, state that uncertainty in notes.
- Return exactly 5 leads as JSON matching this schema:
{
  "leads": [
    {
      "fullName": "string",
      "headline": "string",
      "company": "string",
      "location": "string",
      "linkedinUrl": "string",
      "website": "string",
      "email": "string",
      "fitScore": 0,
      "notes": "string",
      "lastContactDraft": "string"
    }
  ]
}

Business context:
- Market: ${input.market}
- Offer: ${input.offer}
- Ideal customer profile: ${input.idealCustomerProfile}
- Geography: ${input.geography}
- Extra context: ${input.extraContext ?? "None"}
`.trim();

  return callGemini<LeadResearchResponse>(prompt);
}

export async function draftOutreach(input: OutreachDraftInput) {
  const prompt = `
You write concise, respectful cold outreach drafts.

Rules:
- Be specific to the lead and offer.
- Avoid spammy language and fake familiarity.
- Mention only details that could plausibly be public.
- Return JSON only in this schema:
{
  "subject": "string",
  "message": "string"
}

Lead:
- Name: ${input.lead.fullName}
- Headline: ${input.lead.headline}
- Company: ${input.lead.company}
- Location: ${input.lead.location}
- Public notes: ${input.lead.notes}

Business:
- Offer: ${input.offer}
- Tone: ${input.tone}
- Call to action: ${input.callToAction}
`.trim();

  return callGemini<DraftResponse>(prompt);
}
