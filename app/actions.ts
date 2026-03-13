"use server";

import { revalidatePath } from "next/cache";

import { draftOutreach, researchLeads } from "@/lib/gemini";
import { getLeadById, saveGeneratedLeads, updateLead } from "@/lib/leads";
import type { LeadSearchInput } from "@/types/leads";

export async function findLeadsAction(formData: FormData) {
  const input: LeadSearchInput = {
    market: String(formData.get("market") ?? ""),
    offer: String(formData.get("offer") ?? ""),
    idealCustomerProfile: String(formData.get("idealCustomerProfile") ?? ""),
    geography: String(formData.get("geography") ?? ""),
    extraContext: String(formData.get("extraContext") ?? "")
  };

  const result = await researchLeads(input);
  await saveGeneratedLeads(result.leads);
  revalidatePath("/");
}

export async function draftMessageAction(formData: FormData) {
  const leadId = String(formData.get("leadId") ?? "");
  const offer = String(formData.get("offer") ?? "");
  const tone = String(formData.get("tone") ?? "Warm and direct");
  const callToAction = String(
    formData.get("callToAction") ?? "Open to a quick chat next week?"
  );

  const lead = await getLeadById(leadId);

  if (!lead) {
    throw new Error("Lead not found.");
  }

  const draft = await draftOutreach({
    lead,
    offer,
    tone,
    callToAction
  });

  await updateLead({
    ...lead,
    status: "drafted",
    lastContactDraft: `${draft.subject}\n\n${draft.message}`
  });

  revalidatePath("/");
}

export async function updateLeadStatusAction(formData: FormData) {
  const leadId = String(formData.get("leadId") ?? "");
  const status = String(formData.get("status") ?? "");
  const lead = await getLeadById(leadId);

  if (!lead) {
    throw new Error("Lead not found.");
  }

  if (!["new", "saved", "drafted", "contacted"].includes(status)) {
    throw new Error("Invalid status.");
  }

  await updateLead({
    ...lead,
    status: status as "new" | "saved" | "drafted" | "contacted"
  });

  revalidatePath("/");
}
