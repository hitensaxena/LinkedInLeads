import { NextResponse } from "next/server";

import { getActorContext } from "@/lib/auth";
import { runMockGmailScheduler, syncMockReplies } from "@/lib/outreach";

export async function POST(request: Request) {
  const actor = await getActorContext();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    campaignId?: string;
    action?: "send" | "sync_replies";
  };

  if (body.action === "sync_replies") {
    const reply = await syncMockReplies(actor, body.campaignId);
    return NextResponse.json({ reply });
  }

  const sentCount = await runMockGmailScheduler(actor, body.campaignId);
  return NextResponse.json({ sentCount });
}
