import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { WorkspaceState } from "@/types/domain";

const dataDir = path.join(process.cwd(), "data");
const stateFile = path.join(dataDir, "workspace-state.json");

async function ensureDataDir() {
  await mkdir(dataDir, { recursive: true });
}

export async function readSeedWorkspaceState() {
  await ensureDataDir();
  const raw = await readFile(stateFile, "utf8");
  return JSON.parse(raw) as WorkspaceState;
}
