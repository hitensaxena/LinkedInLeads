"use server";

import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth";
import { bootstrapWorkspaceForUser } from "@/lib/repository";
import { createSupabaseServerAuthClient } from "@/lib/supabase";

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const supabase = await createSupabaseServerAuthClient();

  if (!supabase) {
    redirect("/login?error=auth-not-configured");
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect("/login?error=invalid-login");
  }

  redirect("/");
}

export async function signUpAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "");
  const supabase = await createSupabaseServerAuthClient();

  if (!supabase) {
    redirect("/login?error=auth-not-configured");
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName
      }
    }
  });

  if (error) {
    redirect("/login?error=signup-failed");
  }

  redirect("/");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerAuthClient();

  if (supabase) {
    await supabase.auth.signOut();
  }

  redirect("/login");
}

export async function bootstrapWorkspaceAction() {
  const user = await getSessionUser();

  if (!user?.id || !user.email) {
    redirect("/login");
  }

  await bootstrapWorkspaceForUser({
    authUserId: user.id,
    email: user.email,
    name:
      (user.user_metadata?.full_name as string | undefined) ||
      (user.email.split("@")[0] ?? "Operator")
  });

  redirect("/");
}
