import { ShieldCheck } from "lucide-react";

import { LoginForm } from "@/app/login/login-form";
import { SiteHeader } from "@/components/marketing/site-header";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmed?: string; error?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const defaultMode = params.mode === "signup" ? "signup" : "login";
  const initialError =
    params.error === "confirmation_failed"
      ? "We could not confirm that email link. Try the newest confirmation email."
      : params.error === "missing_callback"
        ? "The confirmation link was incomplete. Try the newest confirmation email."
        : undefined;
  const initialMessage =
    params.confirmed === "true"
      ? "Email confirmed. Log in to continue."
      : undefined;

  return (
    <div className="min-h-screen bg-zinc-50">
      <SiteHeader />
      <main className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_0.7fr] lg:px-8">
        <section>
          <ShieldCheck className="h-10 w-10 text-emerald-600" />
          <h1 className="mt-6 max-w-xl text-5xl font-semibold leading-tight text-zinc-950 sm:text-6xl">
            Create your Leadly workspace
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-zinc-600">
            Sign up with Supabase Auth, generate a hashed API key, and start
            testing the Phase 1 mock provider with 25 free credits.
          </p>
          <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
            {["Hashed keys", "Credit ledger", "Stripe-ready"].map((item) => (
              <div
                key={item}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-700"
              >
                {item}
              </div>
            ))}
          </div>
        </section>
        <LoginForm
          defaultMode={defaultMode}
          initialError={initialError}
          initialMessage={initialMessage}
        />
      </main>
    </div>
  );
}
