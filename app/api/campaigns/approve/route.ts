import { NextResponse } from "next/server";

import { getActorContext } from "@/lib/auth";
import { updateCampaignApproval } from "@/lib/repository";

export async function POST(request: Request) {
  const actor = await getActorContext();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    campaignId?: string;
    approvalState?: "sample_approved" | "active" | "paused" | "emergency_stopped";
  };

  if (!body.campaignId || !body.approvalState) {
    return NextResponse.json({ error: "campaignId and approvalState are required." }, { status: 400 });
  }

  const campaign = await updateCampaignApproval(actor, body.campaignId, body.approvalState);
  return NextResponse.json({ campaign });
}
