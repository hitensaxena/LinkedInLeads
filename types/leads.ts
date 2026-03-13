export type LeadStatus = "new" | "saved" | "drafted" | "contacted";

export type Lead = {
  id: string;
  fullName: string;
  headline: string;
  company: string;
  location: string;
  linkedinUrl: string;
  website?: string;
  email?: string;
  fitScore: number;
  status: LeadStatus;
  notes: string;
  lastContactDraft?: string;
  createdAt: string;
  updatedAt: string;
};

export type LeadSearchInput = {
  market: string;
  offer: string;
  idealCustomerProfile: string;
  geography: string;
  extraContext?: string;
};

export type OutreachDraftInput = {
  lead: Lead;
  offer: string;
  tone: string;
  callToAction: string;
};
