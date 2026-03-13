import { redirect } from "next/navigation";

import type { User } from "@supabase/supabase-js";

import { createSupabaseAdminClient, createSupabaseServerAuthClient, isSupabaseConfigured } from "@/lib/supabase";
import type { ActorContext } from "@/types/domain";

export async function getSessionUser() {
  const supabase = await createSupabaseServerAuthClient();

  if (!supabase) {
    return null;
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();

  return user;
}

export async function getAuthState() {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      user: null as User | null
    };
  }

  const user = await getSessionUser();
  return {
    configured: true,
    user
  };
}

export async function getActorContext() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const user = await getSessionUser();
  if (!user?.id || !user.email) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return null;
  }

  const { data: member } = await admin
    .from("members")
    .select("id, workspace_id, email, auth_user_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!member) {
    return null;
  }

  return {
    authUserId: member.auth_user_id,
    email: member.email,
    memberId: member.id,
    workspaceId: member.workspace_id
  } satisfies ActorContext;
}

export async function requireSessionUser() {
  const { configured, user } = await getAuthState();

  if (!configured) {
    throw new Error("Supabase auth is not configured.");
  }

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireActorContext() {
  await requireSessionUser();
  const actor = await getActorContext();

  if (!actor) {
    throw new Error("No workspace membership found for the authenticated operator.");
  }

  return actor;
}
