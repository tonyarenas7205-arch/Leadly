# Leadly

Leadly is a Phase 1 B2B email retrieval API SaaS foundation.

Positioning: **Company domain in. B2B contacts out.**

Phase 1 intentionally uses a safe mock provider. It does not scrape unauthorized websites, private websites, password-protected data, or personal emails. The provider abstraction is ready for a lawful public contact discovery provider in Phase 2.

Do not start Phase 2 until the seeded Supabase integration tests and Stripe webhook tests pass in a test-mode environment.

## Stack

- Next.js App Router
- TypeScript
- Supabase Auth and Postgres
- Stripe Checkout and Billing webhooks
- Vercel

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create local environment values:

```bash
cp .env.example .env.local
```

3. Fill in Supabase and Stripe values in `.env.local`.

4. Apply the Supabase migration in `supabase/migrations`.

5. Start the app:

```bash
npm run dev
```

6. Run the local checks:

```bash
npm run lint
npm run build
npm audit --omit=dev
```

## Supabase Setup

1. Create a Supabase project.
2. Copy the project URL to `NEXT_PUBLIC_SUPABASE_URL`.
3. Copy the anon public key to `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Copy the service role key to `SUPABASE_SERVICE_ROLE_KEY`.
5. Apply `supabase/migrations/20260521000000_initial_phase1.sql`.
6. Confirm Email Auth is enabled in Supabase Auth settings.

The service role key must only be used on the server. Do not expose it to the browser.

Migration options:

```bash
# With the Supabase CLI linked to the target project
supabase db push
```

Or paste the SQL from `supabase/migrations/20260521000000_initial_phase1.sql` into the Supabase SQL editor for the target project.

After applying the migration, confirm:

- `profiles`, `api_keys`, `subscriptions`, `credit_ledger`, `search_logs`, `contacts_cache`, and `suppression_list` exist.
- RLS is enabled on public tables.
- The `handle_new_user` trigger grants 25 signup credits.
- The `spend_credit` RPC exists and is executable only by the service role.

## Stripe Setup

1. Use Stripe test mode.
2. Create recurring monthly Stripe Prices for Starter, Pro, and Agency.
3. Add the Price IDs to `STRIPE_STARTER_PRICE_ID`, `STRIPE_PRO_PRICE_ID`, and `STRIPE_AGENCY_PRICE_ID`.
4. Add your test-mode Stripe secret key to `STRIPE_SECRET_KEY`.
5. Configure a webhook endpoint at `/api/webhooks/stripe`.
6. Add the webhook signing secret to `STRIPE_WEBHOOK_SECRET`.
7. Configure the Stripe Billing Portal if you want to use `/api/billing-portal`.

The webhook route verifies Stripe signatures and ignores unsigned events.

Stripe CLI local webhook testing:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the `whsec_...` value from `stripe listen` into `STRIPE_WEBHOOK_SECRET`, then restart `npm run dev`.

Useful test triggers:

```bash
stripe trigger checkout.session.completed
stripe trigger customer.subscription.created
stripe trigger customer.subscription.updated
stripe trigger invoice.payment_succeeded
```

For full checkout validation, create a checkout session from the pricing page while logged in with a Supabase test user and complete the hosted Stripe test checkout flow.

## Vercel Setup

1. Import the repository into Vercel.
2. Use the default install command: `npm install`.
3. Use the default build command: `npm run build`.
4. Add all variables from `.env.example` to the Vercel project environment.
5. Set `NEXT_PUBLIC_APP_URL` to the deployed app URL.
6. Apply the Supabase migration to the production Supabase project before production traffic.
7. Update the Stripe webhook endpoint to `https://your-domain.vercel.app/api/webhooks/stripe`.
8. Confirm no production route depends on a localhost URL. `NEXT_PUBLIC_APP_URL` controls generated app URLs.

## Live Production Environment Setup

Add these variables in Vercel Project Settings -> Environment Variables for the Production environment. Do not commit real values to git.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_STARTER_PRICE_ID=
STRIPE_PRO_PRICE_ID=
STRIPE_AGENCY_PRICE_ID=
NEXT_PUBLIC_APP_URL=
```

Use Stripe live mode only for production. Stripe product IDs start with `prod_`; Checkout needs Stripe price IDs, which start with `price_`. Set `NEXT_PUBLIC_APP_URL` to the public production URL, such as `https://leadly-gray.vercel.app` or a custom domain.

Create the live Stripe webhook endpoint at:

```text
https://YOUR-PRODUCTION-DOMAIN.com/api/webhooks/stripe
```

Recommended live webhook events:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

After changing production env vars, redeploy the Vercel production deployment.

## Seeded Integration Tests

The seeded integration runner verifies the authenticated API lifecycle against a real Supabase test project and the locally running app.

Start the app first:

```bash
npm run dev
```

Run the integration test only against a disposable test Supabase project:

```bash
LEADLY_INTEGRATION_TEST=1 npm run test:integration
```

Optional:

```bash
LEADLY_TEST_BASE_URL=http://localhost:3000 LEADLY_INTEGRATION_TEST=1 npm run test:integration
```

The script creates a temporary Supabase Auth user, inserts a hashed API key, tests domain search, cache hit behavior, email verification, usage, revoked-key handling, zero-credit handling, and validation-failure credit safety, then deletes the temporary user and cache rows.

## Required Environment Variables

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_STARTER_PRICE_ID=
STRIPE_PRO_PRICE_ID=
STRIPE_AGENCY_PRICE_ID=
NEXT_PUBLIC_APP_URL=
```

## API Routes

- `POST /api/v1/domain-search`
- `POST /api/v1/email-verify`
- `GET /api/v1/usage`
- `POST /api/checkout`
- `POST /api/billing-portal`
- `POST /api/webhooks/stripe`

All `/api/v1/*` routes require an `x-api-key` header. API keys are generated securely, shown once, and stored only as SHA-256 hashes.

## Credits

- Free users receive 25 signup credits.
- Successful domain searches cost 1 credit.
- Successful email verification checks cost 1 credit.
- Failed validation does not deduct credits.
- Deductions are logged in `credit_ledger`.

## Stripe

Pricing constants are defined for:

- Free: 25 credits/month
- Starter: $19/month, 1,000 credits/month
- Pro: $49/month, 5,000 credits/month
- Agency: $149/month, 25,000 credits/month

Use placeholder Stripe Price IDs in development, then replace them with real recurring monthly Price IDs before launch.

## Compliance

Leadly is for lawful B2B use. Leadly does not provide personal emails. Leadly does not scrape private or password-protected data. Users are responsible for outreach compliance. The database includes `suppression_list` for suppression and opt-out support.

## Phase 2 Provider Boundary

The provider contract lives in `lib/providers/contactProvider.ts`. Phase 1 uses `lib/providers/mockProvider.ts`; replace it with a lawful public-data provider behind the same interface when adding real contact discovery.

Known Phase 1 limitation: Leadly returns safe mock provider data only. Do not add scraping, crawler logic, LinkedIn scraping, private-source discovery, or live public contact discovery until Phase 1.5 integration tests pass and Phase 2 begins.
