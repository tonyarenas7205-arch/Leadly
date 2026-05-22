import {
  ArrowRight,
  BadgeCheck,
  Building2,
  DatabaseZap,
  FileCheck2,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import Link from "next/link";

import { CodeWindow } from "@/components/marketing/code-window";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { PLANS } from "@/lib/plans";

const requestCode = `curl -X POST https://api.leadly.dev/api/v1/domain-search \\
  -H "content-type: application/json" \\
  -H "x-api-key: ldly_********" \\
  -d '{"domain":"example.com","limit":10}'`;

const responseCode = `{
  "success": true,
  "domain": "example.com",
  "company": {
    "name": "Example",
    "website": "https://example.com"
  },
  "contacts": [
    {
      "first_name": "Sarah",
      "last_name": "Miller",
      "full_name": "Sarah Miller",
      "title": "Marketing Director",
      "email": "sarah.miller@example.com",
      "email_status": "verified",
      "confidence": 0.91,
      "sources": ["mock_provider"]
    }
  ],
  "meta": {
    "credits_used": 1,
    "credits_remaining": 24,
    "results_count": 1,
    "cached": false
  }
}`;

const steps = [
  {
    title: "Send a company domain",
    description:
      "Normalize raw domains from forms, CRMs, CSVs, and enrichment jobs.",
    icon: Building2,
  },
  {
    title: "Receive structured contacts",
    description:
      "Get predictable JSON with names, titles, likely business emails, confidence, and sources.",
    icon: DatabaseZap,
  },
  {
    title: "Track usage by API key",
    description:
      "Credits, logs, cache hits, and billing are separated from provider logic.",
    icon: KeyRound,
  },
];

const useCases = [
  "Sales teams",
  "Agencies",
  "Recruiters",
  "CRM enrichment",
  "B2B SaaS",
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <section className="border-b border-zinc-200 bg-white">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
            <div className="max-w-2xl">
              <h1 className="text-4xl font-semibold leading-[1.04] text-zinc-950 sm:text-5xl lg:text-6xl">
                Company domain in. B2B contacts out.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-600">
                Leadly is a clean API foundation for retrieving structured B2B
                contacts and likely company email addresses from a domain.
                Phase 1 ships with safe mock data and a provider abstraction
                ready for lawful public contact discovery.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800"
                >
                  Start free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-zinc-200 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-50"
                >
                  Read docs
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-3 gap-4 border-t border-zinc-200 pt-6">
                <div>
                  <p className="text-2xl font-semibold text-zinc-950">25</p>
                  <p className="mt-1 text-sm text-zinc-500">free credits</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-zinc-950">5</p>
                  <p className="mt-1 text-sm text-zinc-500">API routes</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold text-zinc-950">0</p>
                  <p className="mt-1 text-sm text-zinc-500">scraping</p>
                </div>
              </div>
            </div>

            <div className="hidden space-y-4 lg:block">
              <CodeWindow
                title="POST /api/v1/domain-search"
                code={requestCode}
              />
              <CodeWindow
                title="200 OK"
                code={responseCode}
                codeClassName="max-h-[220px]"
              />
            </div>
          </div>
        </section>

        <section className="border-b border-zinc-200 bg-white px-4 py-6 sm:px-6 lg:hidden">
          <div className="mx-auto max-w-3xl space-y-4">
            <CodeWindow
              title="POST /api/v1/domain-search"
              code={requestCode}
              codeClassName="max-h-[180px]"
            />
            <CodeWindow
              title="200 OK"
              code={responseCode}
              codeClassName="max-h-[220px]"
            />
          </div>
        </section>

        <section className="bg-zinc-50 py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold text-zinc-950 sm:text-4xl">
                A clean path from domain to contact JSON
              </h2>
              <p className="mt-4 text-lg leading-8 text-zinc-600">
                Leadly separates authentication, credits, caching, request logs,
                and provider data so each part can evolve without reshaping your
                integration.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step) => (
                <div
                  key={step.title}
                  className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
                >
                  <step.icon className="h-6 w-6 text-emerald-600" />
                  <h3 className="mt-5 text-lg font-semibold text-zinc-950">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-zinc-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-20">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
            <div>
              <h2 className="text-3xl font-semibold text-zinc-950 sm:text-4xl">
                Built for teams that need B2B data in motion
              </h2>
              <p className="mt-4 text-lg leading-8 text-zinc-600">
                Use Leadly anywhere a company domain needs to become clean,
                structured, integration-friendly contact data.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {useCases.map((useCase) => (
                <div
                  key={useCase}
                  className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-4"
                >
                  <UsersRound className="h-5 w-5 text-emerald-600" />
                  <span className="font-medium text-zinc-800">{useCase}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-zinc-200 bg-zinc-950 py-20 text-white">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
            <div className="lg:col-span-1">
              <ShieldCheck className="h-8 w-8 text-emerald-300" />
              <h2 className="mt-5 text-3xl font-semibold">
                Compliance is part of the foundation
              </h2>
            </div>
            <div className="grid gap-4 lg:col-span-2">
              {[
                "Leadly is for lawful B2B use.",
                "Leadly does not provide personal emails.",
                "Leadly does not scrape private or password-protected data.",
                "Users are responsible for outreach compliance.",
                "Suppression and opt-out support is represented in the database structure.",
              ].map((copy) => (
                <div
                  key={copy}
                  className="flex gap-3 rounded-lg border border-white/10 bg-white/5 p-4"
                >
                  <FileCheck2 className="mt-0.5 h-5 w-5 flex-none text-emerald-300" />
                  <p className="text-sm leading-6 text-zinc-200">{copy}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold text-zinc-950 sm:text-4xl">
                  Pricing that maps to credits
                </h2>
                <p className="mt-4 text-lg leading-8 text-zinc-600">
                  Start with free credits, then upgrade as your enrichment
                  workflows grow.
                </p>
              </div>
              <Link
                href="/pricing"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-50"
              >
                View pricing
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-4">
              {Object.values(PLANS).map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-semibold text-zinc-950">{plan.name}</h3>
                    {plan.id === "pro" ? (
                      <Sparkles className="h-4 w-4 text-amber-500" />
                    ) : null}
                  </div>
                  <p className="mt-4 text-3xl font-semibold text-zinc-950">
                    ${plan.monthlyPrice}
                    <span className="text-sm font-medium text-zinc-500">/mo</span>
                  </p>
                  <p className="mt-2 text-sm text-zinc-600">
                    {plan.monthlyCredits.toLocaleString()} credits/month
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-emerald-50 py-20">
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
            <BadgeCheck className="h-10 w-10 text-emerald-700" />
            <h2 className="mt-5 text-3xl font-semibold text-zinc-950 sm:text-4xl">
              Launch the foundation now. Add real providers later.
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-zinc-700">
              Phase 1 gives you auth, billing, credits, usage logs, docs, and a
              safe provider boundary for the next phase of lawful public contact
              discovery.
            </p>
            <Link
              href="/login?mode=signup"
              className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              Create account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
