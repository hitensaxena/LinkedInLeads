import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import { createClient } from "@supabase/supabase-js";

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getArg(flag, fallback = "") {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return fallback;
  }

  return process.argv[index + 1] ?? fallback;
}

function now() {
  return new Date().toISOString();
}

async function readSeed() {
  const seedPath = path.join(process.cwd(), "data", "workspace-state.json");
  const raw = await readFile(seedPath, "utf8");
  return JSON.parse(raw);
}

async function findUserByEmail(admin, email) {
  const perPage = 200;
  let page = 1;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage
    });

    if (error) {
      throw new Error(`Unable to list auth users: ${error.message}`);
    }

    const user = data.users.find((entry) => entry.email?.toLowerCase() === email.toLowerCase());
    if (user) {
      return user;
    }

    if (data.users.length < perPage) {
      return null;
    }

    page += 1;
  }
}

async function ensureOperatorUser(admin, { email, password, name }) {
  let user = await findUserByEmail(admin, email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: name
      }
    });

    if (error || !data.user) {
      throw new Error(`Unable to create operator auth user: ${error?.message ?? "unknown error"}`);
    }

    user = data.user;
  }

  return user;
}

async function bootstrap() {
  const supabaseUrl = requiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const operatorEmail =
    getArg("--email", process.env.BOOTSTRAP_OPERATOR_EMAIL || "").trim() ||
    "developerhiten@gmail.com";
  const operatorPassword =
    getArg("--password", process.env.BOOTSTRAP_OPERATOR_PASSWORD || "").trim();
  const operatorName =
    getArg("--name", process.env.BOOTSTRAP_OPERATOR_NAME || "").trim() ||
    "Hiten Saxena";

  if (!operatorPassword) {
    throw new Error(
      "Provide an operator password with --password or BOOTSTRAP_OPERATOR_PASSWORD."
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const seed = await readSeed();
  const operatorUser = await ensureOperatorUser(admin, {
    email: operatorEmail,
    password: operatorPassword,
    name: operatorName
  });

  const { data: existingMember, error: existingMemberError } = await admin
    .from("members")
    .select("id, workspace_id")
    .eq("auth_user_id", operatorUser.id)
    .maybeSingle();

  if (existingMemberError) {
    throw new Error(`Unable to read operator membership: ${existingMemberError.message}`);
  }

  const timestamp = now();
  const workspaceId = existingMember?.workspace_id ?? randomUUID();
  const memberId = existingMember?.id ?? randomUUID();
  const starterCampaign = seed.campaigns[0];

  if (!existingMember) {
    const { error: workspaceError } = await admin.from("workspaces").insert({
      id: workspaceId,
      name: `${operatorName.split(" ")[0] || "LeadPilot"} Workspace`,
      timezone: seed.workspace.timezone,
      created_at: timestamp
    });

    if (workspaceError) {
      throw new Error(`Unable to create workspace: ${workspaceError.message}`);
    }

    const { error: memberError } = await admin.from("members").insert({
      id: memberId,
      workspace_id: workspaceId,
      auth_user_id: operatorUser.id,
      name: operatorName,
      email: operatorEmail,
      role: "admin",
      created_at: timestamp
    });

    if (memberError) {
      throw new Error(`Unable to create operator member: ${memberError.message}`);
    }
  }

  const { data: existingCampaign } = await admin
    .from("campaigns")
    .select("id")
    .eq("workspace_id", workspaceId)
    .limit(1)
    .maybeSingle();

  if (!existingCampaign && starterCampaign) {
    const { error: campaignError } = await admin.from("campaigns").insert({
      id: randomUUID(),
      workspace_id: workspaceId,
      owner_member_id: memberId,
      name: starterCampaign.name,
      offer: starterCampaign.offer,
      geography: starterCampaign.geography,
      icp_summary: starterCampaign.icpSummary,
      keywords: starterCampaign.keywords,
      negative_keywords: starterCampaign.negativeKeywords,
      person_signals: starterCampaign.personSignals,
      company_signals: starterCampaign.companySignals,
      post_signals: starterCampaign.postSignals,
      messaging_strategy: starterCampaign.messagingStrategy,
      discovery_mode: starterCampaign.discoveryMode,
      approval_state: "draft",
      send_policy: starterCampaign.sendPolicy,
      created_at: timestamp,
      updated_at: timestamp
    });

    if (campaignError) {
      throw new Error(`Unable to create starter campaign: ${campaignError.message}`);
    }
  }

  const { data: existingGmail } = await admin
    .from("gmail_connections")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("member_id", memberId)
    .maybeSingle();

  if (!existingGmail) {
    const { error: gmailError } = await admin.from("gmail_connections").insert({
      id: randomUUID(),
      workspace_id: workspaceId,
      member_id: memberId,
      email: operatorEmail,
      status: "attention_required",
      scopes: ["gmail.send", "gmail.readonly"]
    });

    if (gmailError) {
      throw new Error(`Unable to create Gmail placeholder: ${gmailError.message}`);
    }
  }

  await admin.from("audit_events").insert({
    id: randomUUID(),
    workspace_id: workspaceId,
    actor_member_id: memberId,
    event_type: "bootstrap.script_ran",
    detail: "Supabase bootstrap script ensured operator workspace, member, campaign, and Gmail placeholder.",
    created_at: timestamp
  });

  console.log("Bootstrap complete");
  console.log(`operator_email=${operatorEmail}`);
  console.log(`auth_user_id=${operatorUser.id}`);
  console.log(`workspace_id=${workspaceId}`);
  console.log(`member_id=${memberId}`);
}

bootstrap().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
