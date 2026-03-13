import { randomUUID } from "node:crypto";

import { readLeads, writeLeads } from "@/lib/file-db";
import type { Lead } from "@/types/leads";

export async function getLeads() {
  return readLeads();
}

export async function saveGeneratedLeads(
  incomingLeads: Array<Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">>
) {
  const current = await readLeads();
  const now = new Date().toISOString();

  const normalized = incomingLeads.map((lead) => ({
    ...lead,
    id: randomUUID(),
    status: "new" as const,
    createdAt: now,
    updatedAt: now
  }));

  const next = [...normalized, ...current];
  await writeLeads(next);

  return normalized;
}

export async function updateLead(updatedLead: Lead) {
  const current = await readLeads();
  const next = current.map((lead) =>
    lead.id === updatedLead.id
      ? { ...updatedLead, updatedAt: new Date().toISOString() }
      : lead
  );

  await writeLeads(next);
}

export async function getLeadById(id: string) {
  const leads = await readLeads();
  return leads.find((lead) => lead.id === id) ?? null;
}
