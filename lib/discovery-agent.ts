import { randomUUID } from "node:crypto";

import { generateDiscoveryCandidates } from "@/lib/gemini";
import { insertDiscoveryRun } from "@/lib/repository";
import type { ActorContext, Campaign, DiscoveryRun } from "@/types/domain";

export async function startDiscoveryAgentRun(
  actor: ActorContext,
  campaign: Campaign
) {
  const runId = randomUUID();
  const timestamp = new Date().toISOString();
  const searchQuery = [
    ...campaign.keywords,
    ...campaign.postSignals.slice(0, 2),
    campaign.geography
  ].join(" ");

  const run: DiscoveryRun = {
    id: runId,
    workspaceId: campaign.workspaceId,
    campaignId: campaign.id,
    status: "review_required",
    source: "browser_agent",
    searchQuery,
    summary: "Operator-reviewed candidate batch generated from the current campaign rules.",
    createdAt: timestamp,
    updatedAt: timestamp
  };

  const candidates = await generateDiscoveryCandidates(campaign);
  const hydrated = candidates.map((candidate) => ({
    ...candidate,
    discoveryRunId: runId
  }));

  await insertDiscoveryRun(actor, run, hydrated);
  return { run, candidates: hydrated };
}
