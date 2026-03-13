import { NextResponse } from "next/server";

import { getActorContext } from "@/lib/auth";
import { generateDraftFromEvidence } from "@/lib/gemini";
import { getWorkspaceState, saveDraft } from "@/lib/repository";

export async function POST(request: Request) {
  const actor = await getActorContext();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { leadId?: string };

  if (!body.leadId) {
    return NextResponse.json({ error: "leadId is required." }, { status: 400 });
  }

  const state = await getWorkspaceState(actor);
  const lead = state.leads.find((item) => item.id === body.leadId);

  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  const campaign = state.campaigns.find((item) => item.id === lead.campaignId);
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const version =
    state.messageDrafts
      .filter((item) => item.leadId === lead.id)
      .reduce((highest, draft) => Math.max(highest, draft.version), 0) + 1;

  const draft = await generateDraftFromEvidence({
    campaign,
    lead,
    signals: state.leadSignals.filter((item) => item.leadId === lead.id),
    contacts: state.contactCandidates.filter((item) => item.leadId === lead.id),
    version
  });

  await saveDraft(actor, draft);
  return NextResponse.json({ draftId: draft.id, version: draft.version });
}
