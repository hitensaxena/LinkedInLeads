import { NextResponse } from "next/server";

import { getActorContext } from "@/lib/auth";
import { startDiscoveryAgentRun } from "@/lib/discovery-agent";
import { getWorkspaceState } from "@/lib/repository";

export async function POST(request: Request) {
  const actor = await getActorContext();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { campaignId?: string };
  const state = await getWorkspaceState(actor);
  const campaign = state.campaigns.find((item) => item.id === body.campaignId);

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }

  const result = await startDiscoveryAgentRun(actor, campaign);
  return NextResponse.json({
    run: result.run,
    candidates: result.candidates.length
  });
}
