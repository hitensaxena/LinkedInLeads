import { randomUUID } from "node:crypto";

import type {
  Campaign,
  ContactCandidate,
  DiscoveryCandidate,
  Lead,
  LeadSignal,
  MessageDraft
} from "@/types/domain";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const defaultModel = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

function readApiKey() {
  return process.env.GEMINI_API_KEY ?? "";
}

async function callGemini<T>(prompt: string): Promise<T | null> {
  const apiKey = readApiKey();

  if (!apiKey) {
    return null;
  }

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
          temperature: 0.5,
          responseMimeType: "application/json"
        }
      }),
      cache: "no-store"
    }
  );

  if (!response.ok) {
    return null;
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
    return null;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

type DiscoveryResponse = {
  candidates: Array<{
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
  }>;
};

type DraftResponse = {
  personalizationBrief: string;
  subjectLine: string;
  emailBody: string;
  followUp1: string;
  followUp2: string;
  linkedinDmDraft: string;
  recommendedChannel: "email" | "linkedin_dm";
};

export async function generateDiscoveryCandidates(
  campaign: Campaign
): Promise<DiscoveryCandidate[]> {
  const prompt = `
You are an operator-reviewed B2B lead discovery assistant.

Return JSON only:
{
  "candidates": [
    {
      "fullName": "string",
      "title": "string",
      "company": "string",
      "location": "string",
      "linkedinProfileUrl": "string",
      "companyWebsite": "string",
      "sourcePostUrl": "string",
      "postSnippet": "string",
      "confidence": 0,
      "summary": "string",
      "personSignals": ["string"],
      "companySignals": ["string"],
      "postSignals": ["string"],
      "publicContactHints": ["string"]
    }
  ]
}

Campaign:
- Name: ${campaign.name}
- Offer: ${campaign.offer}
- ICP: ${campaign.icpSummary}
- Geography: ${campaign.geography}
- Person signals: ${campaign.personSignals.join(", ")}
- Company signals: ${campaign.companySignals.join(", ")}
- Post signals: ${campaign.postSignals.join(", ")}
- Keywords: ${campaign.keywords.join(", ")}
- Negative keywords: ${campaign.negativeKeywords.join(", ")}

Constraints:
- Only provide 3 realistic candidate leads.
- Use public profile-style information and public-web contact hints only.
- Make the post snippet specific enough for review.
`.trim();

  const aiResult = await callGemini<DiscoveryResponse>(prompt);
  const timestamp = new Date().toISOString();

  const candidates =
    aiResult?.candidates?.length
      ? aiResult.candidates
      : [
          {
            fullName: "Jordan Lee",
            title: "Founder",
            company: "ParcelFlow",
            location: "New York, NY",
            linkedinProfileUrl: "https://www.linkedin.com/in/jordan-lee-parcelflow/",
            companyWebsite: "https://parcelflow.example.com",
            sourcePostUrl: "https://www.linkedin.com/feed/update/example-jordan",
            postSnippet:
              "We are finally getting traction, but outbound still depends too much on ad hoc founder selling.",
            confidence: 84,
            summary: "Founder calling out inconsistent outbound execution.",
            personSignals: ["founder"],
            companySignals: ["B2B SaaS", "growth stage"],
            postSignals: ["pain point mention", "growth target"],
            publicContactHints: ["jordan@parcelflow.example.com"]
          },
          {
            fullName: "Naomi Briggs",
            title: "Head of Growth",
            company: "Signal Harbor",
            location: "Toronto, CA",
            linkedinProfileUrl: "https://www.linkedin.com/in/naomi-briggs-signal-harbor/",
            companyWebsite: "https://signalharbor.example.com",
            sourcePostUrl: "https://www.linkedin.com/feed/update/example-naomi",
            postSnippet:
              "Trying to scale SDR output without losing relevance. We need better targeting and sequencing.",
            confidence: 80,
            summary: "Growth leader discussing targeting and sequencing quality.",
            personSignals: ["head of growth"],
            companySignals: ["B2B SaaS", "hiring"],
            postSignals: ["process friction", "team growth"],
            publicContactHints: ["naomi@signalharbor.example.com"]
          },
          {
            fullName: "Arjun Mehta",
            title: "VP Revenue",
            company: "LoopStack",
            location: "Bengaluru, IN",
            linkedinProfileUrl: "https://www.linkedin.com/in/arjun-mehta-loopstack/",
            companyWebsite: "https://loopstack.example.com",
            sourcePostUrl: "https://www.linkedin.com/feed/update/example-arjun",
            postSnippet:
              "We are testing outbound again after relying on inbound too heavily. Looking for repeatable prospecting signals.",
            confidence: 77,
            summary: "Revenue leader re-opening outbound and looking for repeatable signals.",
            personSignals: ["revenue leader"],
            companySignals: ["B2B SaaS", "scale-up"],
            postSignals: ["intent to buy/change", "growth target"],
            publicContactHints: ["arjun@loopstack.example.com"]
          }
        ];

  return candidates.map((candidate) => ({
    id: randomUUID(),
    workspaceId: campaign.workspaceId,
    campaignId: campaign.id,
    discoveryRunId: "",
    fullName: candidate.fullName,
    title: candidate.title,
    company: candidate.company,
    location: candidate.location,
    linkedinProfileUrl: candidate.linkedinProfileUrl,
    companyWebsite: candidate.companyWebsite,
    sourcePostUrl: candidate.sourcePostUrl,
    postSnippet: candidate.postSnippet,
    confidence: candidate.confidence,
    summary: candidate.summary,
    personSignals: candidate.personSignals,
    companySignals: candidate.companySignals,
    postSignals: candidate.postSignals,
    publicContactHints: candidate.publicContactHints,
    status: "pending",
    createdAt: timestamp,
    updatedAt: timestamp
  }));
}

export async function generateDraftFromEvidence({
  campaign,
  lead,
  signals,
  contacts,
  version
}: {
  campaign: Campaign;
  lead: Lead;
  signals: LeadSignal[];
  contacts: ContactCandidate[];
  version: number;
}): Promise<MessageDraft> {
  const recommendedContact = contacts.find((item) => item.selectedForSend) ?? contacts[0];
  const signalSummary = signals.map((signal) => `${signal.type}: ${signal.label}`).join(", ");

  const prompt = `
You are writing highly personalized B2B outreach.

Return JSON:
{
  "personalizationBrief": "string",
  "subjectLine": "string",
  "emailBody": "string",
  "followUp1": "string",
  "followUp2": "string",
  "linkedinDmDraft": "string",
  "recommendedChannel": "email"
}

Campaign offer: ${campaign.offer}
Messaging strategy: ${campaign.messagingStrategy}
Lead: ${lead.fullName}, ${lead.title} at ${lead.company}
Source evidence: ${signalSummary}
Lead notes: ${lead.notes}
Recommended contact: ${recommendedContact?.value ?? "No contact"}

Constraints:
- Ground the copy in stored evidence only.
- Keep tone concise and credible.
- Mention one concrete reason the lead is a fit.
`.trim();

  const aiDraft = await callGemini<DraftResponse>(prompt);
  const timestamp = new Date().toISOString();

  return {
    id: randomUUID(),
    workspaceId: lead.workspaceId,
    campaignId: lead.campaignId,
    leadId: lead.id,
    version,
    recommendedChannel: aiDraft?.recommendedChannel ?? "email",
    recommendedContactId: recommendedContact?.id,
    personalizationBrief:
      aiDraft?.personalizationBrief ??
      `${lead.fullName} is talking publicly about ${signals
        .filter((signal) => signal.type === "post")
        .map((signal) => signal.label)
        .join(", ")}, which aligns with ${campaign.offer}.`,
    subjectLine:
      aiDraft?.subjectLine ?? `${lead.company}: a lighter way to stabilize outbound`,
    emailBody:
      aiDraft?.emailBody ??
      `Hi ${lead.fullName.split(" ")[0]},\n\nI came across your recent post about ${signals
        .filter((signal) => signal.type === "post")
        .map((signal) => signal.label)
        .join(" and ")}. It felt like a strong match for the kind of outbound system we build for lean growth teams.\n\nIf useful, I can share a simple approach for improving targeting and message consistency without adding process overhead.\n\nBest,\nHiten`,
    followUp1:
      aiDraft?.followUp1 ??
      `Quick follow-up in case outbound process consistency is still a priority this quarter. Happy to send a few tailored ideas.`,
    followUp2:
      aiDraft?.followUp2 ??
      `Final nudge from me. If improving pipeline quality is on the roadmap, I can share a short teardown based on what you posted.`,
    linkedinDmDraft:
      aiDraft?.linkedinDmDraft ??
      `Hi ${lead.fullName.split(" ")[0]}, I saw your post on ${signals
        .filter((signal) => signal.type === "post")
        .map((signal) => signal.label)
        .join(", ")} and had one idea that could help tighten outbound execution.`,
    status: "generated",
    generatedAt: timestamp
  };
}
