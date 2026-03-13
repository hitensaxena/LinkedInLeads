import { NextResponse } from "next/server";

import { getActorContext } from "@/lib/auth";
import { approveCandidateToLead, rejectCandidate } from "@/lib/repository";

export async function POST(request: Request) {
  const actor = await getActorContext();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    candidateId?: string;
    decision?: "approve" | "reject";
  };

  if (!body.candidateId || !body.decision) {
    return NextResponse.json({ error: "Missing candidateId or decision." }, { status: 400 });
  }

  if (body.decision === "approve") {
    const lead = await approveCandidateToLead(actor, body.candidateId);
    return NextResponse.json({ status: "approved", leadId: lead.id });
  }

  await rejectCandidate(actor, body.candidateId);
  return NextResponse.json({ status: "rejected" });
}
