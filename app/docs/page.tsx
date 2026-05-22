import { BookOpen, ShieldCheck } from "lucide-react";

import { CodeWindow } from "@/components/marketing/code-window";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

const domainCurl = `curl -X POST https://your-app.vercel.app/api/v1/domain-search \\
  -H "content-type: application/json" \\
  -H "x-api-key: ldly_********_********" \\
  -d '{"domain":"example.com","limit":10}'`;

const domainJs = `const response = await fetch("/api/v1/domain-search", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "x-api-key": process.env.LEADLY_API_KEY
  },
  body: JSON.stringify({ domain: "example.com", limit: 10 })
});

const data = await response.json();`;

const domainResponse = `{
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

const verifyCurl = `curl -X POST https://your-app.vercel.app/api/v1/email-verify \\
  -H "content-type: application/json" \\
  -H "x-api-key: ldly_********_********" \\
  -d '{"email":"sarah@example.com"}'`;

const verifyJs = `const response = await fetch("/api/v1/email-verify", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "x-api-key": process.env.LEADLY_API_KEY
  },
  body: JSON.stringify({ email: "sarah@example.com" })
});

const data = await response.json();`;

const verifyResponse = `{
  "success": true,
  "email": "sarah@example.com",
  "status": "valid",
  "confidence": 0.86,
  "checks": {
    "syntax": true,
    "domain_format": true,
    "personal_email": false,
    "disposable": false
  },
  "meta": {
    "credits_used": 1,
    "credits_remaining": 23
  }
}`;

const usageCurl = `curl https://your-app.vercel.app/api/v1/usage \\
  -H "x-api-key: ldly_********_********"`;

const usageResponse = `{
  "success": true,
  "plan": {
    "id": "free",
    "name": "Free",
    "monthly_credits": 25,
    "status": "free"
  },
  "credits_remaining": 23,
  "credits_used_this_month": 2,
  "recent_usage_count": 2
}`;

const errorRows = [
  ["400", "validation_error", "Malformed JSON, invalid email, or invalid domain."],
  ["401", "missing_api_key", "No x-api-key header was provided."],
  ["401", "invalid_api_key", "The provided API key is invalid or revoked."],
  ["402", "insufficient_credits", "The account does not have enough credits."],
  ["429", "rate_limited", "The request exceeded the per-minute API limit."],
  ["500", "server_error", "An unexpected server or provider error occurred."],
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <section className="border-b border-zinc-200 bg-white py-16">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex max-w-3xl flex-col gap-5">
              <BookOpen className="h-9 w-9 text-emerald-600" />
              <h1 className="text-5xl font-semibold leading-tight text-zinc-950 sm:text-6xl">
                Leadly API docs
              </h1>
              <p className="text-lg leading-8 text-zinc-600">
                Authenticate with an API key, send a company domain, and receive
                structured Phase 1 mock B2B contact data. No real scraping is
                performed in Phase 1.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-zinc-50 py-12">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
            <aside className="hidden lg:block">
              <nav className="sticky top-24 space-y-2 text-sm font-medium text-zinc-600">
                {[
                  ["Authentication", "#authentication"],
                  ["Domain search", "#domain-search"],
                  ["Email verify", "#email-verify"],
                  ["Usage", "#usage"],
                  ["Errors", "#errors"],
                  ["Rate limits", "#rate-limits"],
                  ["Compliance", "#compliance"],
                ].map(([label, href]) => (
                  <a
                    key={href}
                    href={href}
                    className="block rounded-lg px-3 py-2 hover:bg-white hover:text-zinc-950"
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </aside>

            <div className="min-w-0 space-y-8">
              <section
                id="authentication"
                className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-2xl font-semibold text-zinc-950">
                  Authentication
                </h2>
                <p className="mt-3 text-sm leading-6 text-zinc-600">
                  Every API endpoint requires an API key in the{" "}
                  <code className="rounded bg-zinc-100 px-1.5 py-1 font-mono text-zinc-900">
                    x-api-key
                  </code>{" "}
                  header. Leadly stores only a SHA-256 hash of the key and shows
                  the full key once after generation.
                </p>
              </section>

              <section
                id="domain-search"
                className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-2xl font-semibold text-zinc-950">
                  POST /api/v1/domain-search
                </h2>
                <p className="mt-3 text-sm leading-6 text-zinc-600">
                  Search a company domain for structured B2B contacts. Phase 1
                  checks cache first and uses the safe mock provider on cache
                  miss.
                </p>
                <div className="mt-5 grid gap-4">
                  <CodeWindow title="curl" code={domainCurl} />
                  <CodeWindow title="JavaScript" code={domainJs} />
                  <CodeWindow title="Response" code={domainResponse} />
                </div>
              </section>

              <section
                id="email-verify"
                className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-2xl font-semibold text-zinc-950">
                  POST /api/v1/email-verify
                </h2>
                <p className="mt-3 text-sm leading-6 text-zinc-600">
                  Validate syntax, domain format, personal domains, and common
                  disposable domains. Phase 1 does not perform SMTP mailbox
                  checks or claim live inbox verification. Verification returns{" "}
                  <code className="rounded bg-zinc-100 px-1.5 py-1 font-mono">
                    valid
                  </code>
                  ,{" "}
                  <code className="rounded bg-zinc-100 px-1.5 py-1 font-mono">
                    risky
                  </code>
                  ,{" "}
                  <code className="rounded bg-zinc-100 px-1.5 py-1 font-mono">
                    invalid
                  </code>
                  , or{" "}
                  <code className="rounded bg-zinc-100 px-1.5 py-1 font-mono">
                    unknown
                  </code>
                  .
                </p>
                <div className="mt-5 grid gap-4">
                  <CodeWindow title="curl" code={verifyCurl} />
                  <CodeWindow title="JavaScript" code={verifyJs} />
                  <CodeWindow title="Response" code={verifyResponse} />
                </div>
              </section>

              <section
                id="usage"
                className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-2xl font-semibold text-zinc-950">
                  GET /api/v1/usage
                </h2>
                <p className="mt-3 text-sm leading-6 text-zinc-600">
                  Retrieve the current plan, credits remaining, credits used
                  this month, and recent usage count.
                </p>
                <div className="mt-5 grid gap-4">
                  <CodeWindow title="curl" code={usageCurl} />
                  <CodeWindow title="Response" code={usageResponse} />
                </div>
              </section>

              <section
                id="errors"
                className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-2xl font-semibold text-zinc-950">
                  Error codes
                </h2>
                <div className="mt-5 overflow-x-auto rounded-lg border border-zinc-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-50 text-zinc-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">HTTP</th>
                        <th className="px-4 py-3 font-semibold">Code</th>
                        <th className="px-4 py-3 font-semibold">Meaning</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {errorRows.map(([status, code, meaning]) => (
                        <tr key={`${status}-${code}`}>
                          <td className="px-4 py-3 font-mono">{status}</td>
                          <td className="px-4 py-3 font-mono text-zinc-950">
                            {code}
                          </td>
                          <td className="px-4 py-3 text-zinc-600">{meaning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section
                id="rate-limits"
                className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-2xl font-semibold text-zinc-950">
                  Rate limits
                </h2>
                <p className="mt-3 text-sm leading-6 text-zinc-600">
                  Phase 1 includes an in-memory per-key limiter suitable for
                  development and low-volume deployments: 120 domain searches,
                  180 email verifications, and 300 usage reads per minute. For
                  higher-volume production traffic, move the limiter to Redis or
                  Vercel KV so limits are shared across regions and functions.
                </p>
              </section>

              <section
                id="compliance"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-6"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-emerald-700" />
                  <h2 className="text-2xl font-semibold text-zinc-950">
                    Compliance note
                  </h2>
                </div>
                <div className="mt-4 space-y-3 text-sm leading-6 text-zinc-700">
                  <p>Leadly is for lawful B2B use.</p>
                  <p>Leadly does not provide personal emails.</p>
                  <p>
                    Leadly does not scrape private or password-protected data.
                  </p>
                  <p>Users are responsible for outreach compliance.</p>
                  <p>
                    The database includes suppression and opt-out support for
                    future compliance workflows.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
