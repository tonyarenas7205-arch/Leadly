import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type JsonObject = Record<string, unknown>;

const REQUIRED_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

const TEST_PREFIX = "leadly-production-test";

function loadEnvFile(path: string) {
  if (!existsSync(path)) {
    return;
  }

  const content = readFileSync(path, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed
      .slice(separator + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function requiredEnv(name: string) {
  const value = process.env[name];
  assert(value, `Missing required environment variable: ${name}`);
  return value;
}

function hashApiKey(apiKey: string) {
  return createHash("sha256").update(apiKey).digest("hex");
}

function generateApiKeyMaterial() {
  const visible = randomBytes(4).toString("hex");
  const secret = randomBytes(32).toString("base64url");
  const keyPrefix = `ldly_${visible}`;
  const apiKey = `${keyPrefix}_${secret}`;

  return {
    apiKey,
    keyHash: hashApiKey(apiKey),
    keyPrefix,
  };
}

async function apiFetch(path: string, init: RequestInit = {}) {
  const baseUrl =
    process.env.LEADLY_TEST_BASE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  const response = await fetch(`${baseUrl}${path}`, init);
  const body = (await response.json().catch(() => null)) as JsonObject | null;

  return { response, body };
}

function expectStatus(
  result: Awaited<ReturnType<typeof apiFetch>>,
  status: number,
  label: string,
) {
  assert(
    result.response.status === status,
    `${label}: expected HTTP ${status}, got ${result.response.status} with ${JSON.stringify(result.body)}`,
  );
}

function expectSuccess(result: Awaited<ReturnType<typeof apiFetch>>, label: string) {
  expectStatus(result, 200, label);
  assert(result.body?.success === true, `${label}: expected success true`);
}

function expectErrorCode(
  result: Awaited<ReturnType<typeof apiFetch>>,
  status: number,
  code: string,
  label: string,
) {
  expectStatus(result, status, label);
  const error = result.body?.error as JsonObject | undefined;
  assert(error?.code === code, `${label}: expected error code ${code}`);
}

async function getCreditBalance(
  supabase: SupabaseClient,
  userId: string,
) {
  const { data, error } = await supabase
    .from("credit_ledger")
    .select("amount")
    .eq("user_id", userId);

  if (error) {
    throw error;
  }

  return (data ?? []).reduce(
    (total, entry: { amount: number }) => total + entry.amount,
    0,
  );
}

async function main() {
  if (process.env.LEADLY_INTEGRATION_TEST !== "1") {
    throw new Error(
      "Refusing to run seeded integration tests. Set LEADLY_INTEGRATION_TEST=1 when targeting a disposable Supabase test project.",
    );
  }

  for (const name of REQUIRED_ENV) {
    requiredEnv(name);
  }

  const supabase = createClient(
    requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );

  const stamp = Date.now();
  const email = `${TEST_PREFIX}+${stamp}@example.com`;
  const password = `${randomBytes(18).toString("base64url")}Aa1!`;
  const testDomain = `${TEST_PREFIX}-${stamp}.example.com`;
  let userId: string | undefined;
  const cleanupDomains = new Set<string>([testDomain]);

  try {
    const home = await fetch(
      process.env.LEADLY_TEST_BASE_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "http://localhost:3000",
    );
    assert(home.ok, "Leadly app is not reachable. Start it with npm run dev.");

    const missingKey = await apiFetch("/api/v1/usage");
    expectErrorCode(missingKey, 401, "missing_api_key", "usage missing key");

    const invalidKey = await apiFetch("/api/v1/usage", {
      headers: { "x-api-key": "ldly_invalid_key" },
    });
    expectErrorCode(invalidKey, 401, "invalid_api_key", "usage invalid key");

    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: "Leadly Integration Test" },
      });

    if (createError) {
      throw createError;
    }

    userId = created.user.id;

    await new Promise((resolve) => setTimeout(resolve, 500));

    const initialBalance = await getCreditBalance(supabase, userId);
    assert(
      initialBalance >= 25,
      `Expected signup credits to create at least 25 credits, got ${initialBalance}`,
    );

    const key = generateApiKeyMaterial();
    const { data: apiKeyRow, error: keyError } = await supabase
      .from("api_keys")
      .insert({
        user_id: userId,
        key_hash: key.keyHash,
        key_prefix: key.keyPrefix,
        name: "Integration test key",
      })
      .select("id, key_hash, key_prefix")
      .single();

    if (keyError) {
      throw keyError;
    }

    assert(apiKeyRow.key_hash === key.keyHash, "Stored API key hash mismatch");
    assert(apiKeyRow.key_hash !== key.apiKey, "Plaintext API key was stored");
    assert(apiKeyRow.key_prefix === key.keyPrefix, "Stored API key prefix mismatch");

    const authHeaders = {
      "content-type": "application/json",
      "x-api-key": key.apiKey,
    };

    const missingDomain = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ limit: 1 }),
    });
    expectErrorCode(missingDomain, 400, "validation_error", "domain missing");
    assert(
      (await getCreditBalance(supabase, userId)) === initialBalance,
      "Missing-domain validation deducted credits",
    );

    const invalidDomain = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: "not a domain", limit: 1 }),
    });
    expectErrorCode(invalidDomain, 400, "invalid_domain", "domain invalid");

    const highLimit = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: testDomain, limit: 999 }),
    });
    expectErrorCode(highLimit, 400, "validation_error", "domain limit too high");

    const searchOne = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: testDomain, limit: 2 }),
    });
    expectSuccess(searchOne, "domain cache miss");
    assert(searchOne.body?.domain === testDomain, "Domain was not normalized");
    assert(
      (searchOne.body?.meta as JsonObject)?.cached === false,
      "First domain search should be cache miss",
    );
    assert(
      (await getCreditBalance(supabase, userId)) === initialBalance - 1,
      "First domain search did not deduct exactly 1 credit",
    );

    const { data: cacheRows, error: cacheError } = await supabase
      .from("contacts_cache")
      .select("domain, contact_data")
      .eq("domain", testDomain);
    if (cacheError) {
      throw cacheError;
    }
    assert(cacheRows?.length === 1, "contacts_cache entry was not created");

    const { count: firstLogCount, error: firstLogError } = await supabase
      .from("search_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("endpoint", "/api/v1/domain-search")
      .eq("domain", testDomain);
    if (firstLogError) {
      throw firstLogError;
    }
    assert((firstLogCount ?? 0) >= 1, "search_logs entry was not created");

    const searchTwo = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: testDomain, limit: 2 }),
    });
    expectSuccess(searchTwo, "domain cache hit");
    assert(
      (searchTwo.body?.meta as JsonObject)?.cached === true,
      "Second domain search should be cache hit",
    );
    assert(
      (await getCreditBalance(supabase, userId)) === initialBalance - 2,
      "Cache-hit domain search should still cost 1 credit",
    );

    for (const domainInput of [
      `https://${testDomain}/path?utm=test`,
      `https://www.${testDomain}/path?utm=test`,
    ]) {
      const normalized = await apiFetch("/api/v1/domain-search", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ domain: domainInput, limit: 1 }),
      });
      expectSuccess(normalized, `normalized domain ${domainInput}`);
      assert(normalized.body?.domain === testDomain, "Domain normalization failed");
      cleanupDomains.add(testDomain);
    }

    const omittedLimit = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: `fresh-${testDomain}` }),
    });
    expectSuccess(omittedLimit, "domain omitted limit");
    cleanupDomains.add(`fresh-${testDomain}`);

    const invalidEmail = await apiFetch("/api/v1/email-verify", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ email: "bad-email" }),
    });
    expectErrorCode(invalidEmail, 400, "validation_error", "invalid email");
    const balanceBeforeValidEmail = await getCreditBalance(supabase, userId);

    const validEmail = await apiFetch("/api/v1/email-verify", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ email: `sarah@${testDomain}` }),
    });
    expectSuccess(validEmail, "valid business email");
    assert(validEmail.body?.status === "valid", "Business email should be valid");
    assert(
      (await getCreditBalance(supabase, userId)) === balanceBeforeValidEmail - 1,
      "Email verification did not deduct exactly 1 credit",
    );

    const personalEmail = await apiFetch("/api/v1/email-verify", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ email: "sarah@gmail.com" }),
    });
    expectSuccess(personalEmail, "personal email");
    assert(personalEmail.body?.status === "risky", "Personal email should be risky");

    const disposableEmail = await apiFetch("/api/v1/email-verify", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ email: "sarah@mailinator.com" }),
    });
    expectSuccess(disposableEmail, "disposable email");
    assert(
      disposableEmail.body?.status === "invalid",
      "Disposable email should be invalid",
    );

    const usage = await apiFetch("/api/v1/usage", {
      headers: { "x-api-key": key.apiKey },
    });
    expectSuccess(usage, "usage valid key");
    assert(
      typeof usage.body?.credits_remaining === "number",
      "Usage should include credits_remaining",
    );

    const balanceBeforeZero = await getCreditBalance(supabase, userId);
    if (balanceBeforeZero > 0) {
      const { error: zeroError } = await supabase.from("credit_ledger").insert({
        user_id: userId,
        amount: -balanceBeforeZero,
        reason: "integration_zero_balance",
        endpoint: "integration_test",
      });
      if (zeroError) {
        throw zeroError;
      }
    }

    const zeroCreditSearch = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: `zero-${testDomain}`, limit: 1 }),
    });
    expectErrorCode(
      zeroCreditSearch,
      402,
      "insufficient_credits",
      "zero-credit domain search",
    );

    const zeroValidation = await apiFetch("/api/v1/domain-search", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ domain: "not a domain" }),
    });
    expectErrorCode(
      zeroValidation,
      400,
      "invalid_domain",
      "zero-credit validation failure",
    );
    assert(
      (await getCreditBalance(supabase, userId)) === 0,
      "Validation failure changed zero-credit balance",
    );

    const { error: revokeError } = await supabase
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", apiKeyRow.id);
    if (revokeError) {
      throw revokeError;
    }

    const revokedUsage = await apiFetch("/api/v1/usage", {
      headers: { "x-api-key": key.apiKey },
    });
    expectErrorCode(revokedUsage, 401, "invalid_api_key", "revoked key usage");

    console.log("Leadly integration tests passed.");
  } finally {
    if (userId) {
      await supabase.auth.admin.deleteUser(userId);
    }

    for (const domain of cleanupDomains) {
      await supabase.from("contacts_cache").delete().eq("domain", domain);
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
