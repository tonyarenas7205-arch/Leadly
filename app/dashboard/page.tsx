import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CreditCard,
  Gauge,
  KeyRound,
  LogOut,
  Zap,
} from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";

import { signOutAction } from "@/app/login/actions";
import { ApiKeyManager } from "@/components/dashboard/api-key-manager";
import { BillingPortalButton } from "@/components/dashboard/billing-portal-button";
import { CheckoutButton } from "@/components/marketing/checkout-button";
import { CodeWindow } from "@/components/marketing/code-window";
import { SiteHeader } from "@/components/marketing/site-header";
import { requireCurrentUser } from "@/lib/auth/session";
import { getCreditBalance, getCreditsUsedThisMonth } from "@/lib/credits";
import { hasSupabaseAdminEnv } from "@/lib/env";
import { getPlan } from "@/lib/plans";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getActiveApiKeyForUser } from "@/lib/api-keys";

export const dynamic = "force-dynamic";

type SearchLog = {
  id: string;
  endpoint: string;
  domain: string | null;
  status: string;
  credits_used: number;
  response_time_ms: number;
  created_at: string;
};

async function getDashboardData(userId: string) {
  const supabase = getSupabaseAdmin();
  const [activeKey, balance, usedThisMonth, subscriptionResult, logsResult] =
    await Promise.all([
      getActiveApiKeyForUser(userId),
      getCreditBalance(userId),
      getCreditsUsedThisMonth(userId),
      supabase
        .from("subscriptions")
        .select("plan, status, current_period_end, stripe_customer_id")
        .eq("user_id", userId)
        .in("status", ["active", "trialing", "checkout_pending"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("search_logs")
        .select(
          "id, endpoint, domain, status, credits_used, response_time_ms, created_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  if (subscriptionResult.error) {
    throw subscriptionResult.error;
  }

  if (logsResult.error) {
    throw logsResult.error;
  }

  return {
    activeKey,
    balance,
    usedThisMonth,
    subscription: subscriptionResult.data,
    logs: (logsResult.data ?? []) as SearchLog[],
  };
}

export default async function DashboardPage() {
  if (!hasSupabaseAdminEnv()) {
    return (
      <div className="min-h-screen bg-zinc-50">
        <SiteHeader />
        <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-3xl items-center px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
            <KeyRound className="h-8 w-8 text-emerald-600" />
            <h1 className="mt-5 text-3xl font-semibold text-zinc-950">
              Connect Supabase to use the dashboard
            </h1>
            <p className="mt-4 text-sm leading-6 text-zinc-600">
              Add the Supabase public and service-role values from{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono">
                .env.example
              </code>{" "}
              to{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono">
                .env.local
              </code>
              , run the migration, and restart the dev server.
            </p>
          </div>
        </main>
      </div>
    );
  }

  const user = await requireCurrentUser();
  const data = await getDashboardData(user.id);
  const plan = getPlan(data.subscription?.plan);
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const fallbackAppUrl = host ? `${protocol}://${host}` : "http://localhost:3000";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? fallbackAppUrl;
  const quickStart = `curl -X POST ${appUrl}/api/v1/domain-search \\
  -H "content-type: application/json" \\
  -H "x-api-key: ${data.activeKey?.key_prefix ?? "ldly_your_key"}_********" \\
  -d '{"domain":"example.com","limit":10}'`;

  return (
    <div className="min-h-screen bg-zinc-50">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-medium text-zinc-500">
              Signed in as {user.email}
            </p>
            <h1 className="mt-2 text-4xl font-semibold text-zinc-950">
              Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/docs"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-50"
            >
              <BookOpen className="h-4 w-4" />
              Docs
            </Link>
            <form action={signOutAction}>
              <button className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50">
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-zinc-500">Plan</p>
              <CreditCard className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-4 text-3xl font-semibold text-zinc-950">
              {plan.name}
            </p>
            <p className="mt-2 text-sm text-zinc-600">
              {plan.monthlyCredits.toLocaleString()} credits/month
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-zinc-500">
                Credits remaining
              </p>
              <Zap className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-4 text-3xl font-semibold text-zinc-950">
              {data.balance.toLocaleString()}
            </p>
            <p className="mt-2 text-sm text-zinc-600">
              {data.usedThisMonth.toLocaleString()} used this month
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-zinc-500">Recent usage</p>
              <Gauge className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-4 text-3xl font-semibold text-zinc-950">
              {data.logs.length}
            </p>
            <p className="mt-2 text-sm text-zinc-600">
              Latest requests shown below
            </p>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.8fr]">
          <div className="space-y-6">
            <ApiKeyManager initialKeyPrefix={data.activeKey?.key_prefix} />
            <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-semibold text-zinc-950">
                  Recent searches
                </h2>
              </div>
              <div className="mt-5 overflow-hidden rounded-lg border border-zinc-200">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-50 text-zinc-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Endpoint</th>
                      <th className="px-4 py-3 font-semibold">Domain</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Credits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 bg-white">
                    {data.logs.length ? (
                      data.logs.map((log) => (
                        <tr key={log.id}>
                          <td className="px-4 py-3 font-mono text-xs text-zinc-700">
                            {log.endpoint.replace("/api/v1/", "")}
                          </td>
                          <td className="px-4 py-3 text-zinc-700">
                            {log.domain ?? "-"}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-lg bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-700">
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-zinc-700">
                            {log.credits_used}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-8 text-center text-sm text-zinc-500"
                        >
                          No API requests yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-zinc-950">
                Quick start
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-600">
                Generate an API key, then call the domain-search endpoint with
                the key in the x-api-key header.
              </p>
              <CodeWindow className="mt-4" title="curl" code={quickStart} />
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="text-base font-semibold text-zinc-950">
                Need more credits?
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-700">
                Upgrade to Pro for 5,000 credits per month and keep your API
                workflow moving.
              </p>
              <CheckoutButton plan="pro" label="Upgrade to Pro" className="mt-4" />
              {data.subscription?.stripe_customer_id ? (
                <div className="mt-3">
                  <BillingPortalButton />
                </div>
              ) : null}
              <Link
                href="/pricing"
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:text-emerald-900"
              >
                Compare plans
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
