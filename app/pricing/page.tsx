import { ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";

import { CheckoutButton } from "@/components/marketing/checkout-button";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { PLANS, PAID_PLAN_IDS } from "@/lib/plans";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <section className="border-b border-zinc-200 bg-white py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <h1 className="text-5xl font-semibold leading-tight text-zinc-950 sm:text-6xl">
                Simple credit plans for B2B enrichment APIs
              </h1>
              <p className="mt-6 text-lg leading-8 text-zinc-600">
                Each successful domain search or email verification costs one
                credit. Failed validation never deducts credits.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-zinc-50 py-16">
          <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
            {Object.values(PLANS).map((plan) => (
              <div
                key={plan.id}
                className="flex flex-col rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-zinc-950">
                    {plan.name}
                  </h2>
                  <p className="mt-3 min-h-12 text-sm leading-6 text-zinc-600">
                    {plan.description}
                  </p>
                  <div className="mt-6 flex items-end gap-1">
                    <span className="text-4xl font-semibold text-zinc-950">
                      ${plan.monthlyPrice}
                    </span>
                    <span className="pb-1 text-sm font-medium text-zinc-500">
                      /mo
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-emerald-700">
                    {plan.monthlyCredits.toLocaleString()} credits/month
                  </p>
                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2 text-sm text-zinc-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-emerald-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.id === "free" ? (
                  <Link
                    href="/login?mode=signup"
                    className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-50"
                  >
                    Start free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <CheckoutButton
                    plan={plan.id}
                    label={`Choose ${plan.name}`}
                    className="mt-8 w-full"
                  />
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white py-16">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
            <div className="rounded-lg border border-zinc-200 p-6">
              <h2 className="font-semibold text-zinc-950">Credit usage</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-600">
                Domain search and email verification each cost one credit only
                after successful validation and processing.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 p-6">
              <h2 className="font-semibold text-zinc-950">Stripe billing</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-600">
                Paid plans use Stripe Checkout subscriptions with placeholder
                price IDs configured through environment variables.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 p-6">
              <h2 className="font-semibold text-zinc-950">Plan upgrades</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-600">
                Webhooks update subscription status and grant monthly credits
                once per billing period.
              </p>
            </div>
          </div>
          <div className="mx-auto mt-10 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="text-sm leading-6 text-zinc-500">
              Paid plan IDs expected in Phase 1:{" "}
              {PAID_PLAN_IDS.map((plan) => PLANS[plan].name).join(", ")}.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
