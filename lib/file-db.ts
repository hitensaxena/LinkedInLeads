import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Lead } from "@/types/leads";

const dataDir = path.join(process.cwd(), "data");
const leadsFile = path.join(dataDir, "leads.json");

async function ensureDataDir() {
  await mkdir(dataDir, { recursive: true });
}

export async function readLeads(): Promise<Lead[]> {
  await ensureDataDir();

  try {
    const raw = await readFile(leadsFile, "utf8");
    return JSON.parse(raw) as Lead[];
  } catch {
    return [];
  }
}

export async function writeLeads(leads: Lead[]) {
  await ensureDataDir();
  await writeFile(leadsFile, JSON.stringify(leads, null, 2));
}
