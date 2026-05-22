"use server";

import { redirect } from "next/navigation";

import { getAppUrl, hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthActionState =
  | {
      mode?: "login" | "signup";
      error?: string;
      message?: string;
    }
  | undefined;

export async function authAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!hasSupabaseEnv()) {
    return {
      error:
        "Supabase environment variables are not configured. Add them to .env.local first.",
    };
  }

  const mode = formData.get("mode");
  const authMode = mode === "signup" ? "signup" : "login";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (!email || !password) {
    return { mode: authMode, error: "Email and password are required." };
  }

  const supabase = await createSupabaseServerClient();

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${getAppUrl()}/auth/callback?next=/dashboard`,
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      return { mode: "signup", error: error.message };
    }

    if (!data.session) {
      return {
        mode: "signup",
        message:
          "Account created. Check your email to confirm your address, then log in.",
      };
    }

    redirect("/dashboard");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return {
        mode: "login",
        error:
          "Email not confirmed. Check your inbox for the Supabase confirmation link, then log in.",
      };
    }

    return { mode: "login", error: error.message };
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}
