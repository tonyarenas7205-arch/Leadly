import { ApiError, handleApiError } from "@/lib/api/response";
import { authenticateApiRequest } from "@/lib/api-keys";
import { deductCredits, ensureCredits } from "@/lib/credits";
import { mockProvider } from "@/lib/providers/mockProvider";
import { checkRateLimit } from "@/lib/rate-limit/in-memory";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Contact } from "@/lib/types";
import { logApiRequest } from "@/lib/usage/logs";
import {
  companyNameFromDomain,
  domainSearchSchema,
  normalizeDomain,
} from "@/lib/validation/domain";

export const runtime = "nodejs";

const ENDPOINT = "/api/v1/domain-search";

export async function POST(request: Request) {
  const startedAt = Date.now();
  let auth:
    | {
        id: string;
        user_id: string;
        key_prefix: string;
      }
    | undefined;
  let normalizedDomain: string | undefined;

  try {
    auth = await authenticateApiRequest(request);

    const limit = checkRateLimit(`domain-search:${auth.id}`, 120, 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, "rate_limited", "Rate limit exceeded.", {
        reset_at: new Date(limit.resetAt).toISOString(),
      });
    }

    const payload = await request.json().catch(() => null);
    const parsed = domainSearchSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "validation_error",
        "Request body must include a valid domain and optional limit.",
        parsed.error.flatten(),
      );
    }

    try {
      normalizedDomain = normalizeDomain(parsed.data.domain);
    } catch (error) {
      throw new ApiError(
        400,
        "invalid_domain",
        error instanceof Error
          ? error.message
          : "Enter a valid company domain, such as example.com.",
      );
    }

    await ensureCredits(auth.user_id, 1);

    const supabase = getSupabaseAdmin();
    const { data: cached, error: cacheError } = await supabase
      .from("contacts_cache")
      .select("domain, company_name, contact_data")
      .eq("domain", normalizedDomain)
      .maybeSingle();

    if (cacheError) {
      throw cacheError;
    }

    const cachedContacts = Array.isArray(cached?.contact_data)
      ? (cached.contact_data as Contact[])
      : null;

    const providerResult = cachedContacts
      ? {
          domain: normalizedDomain,
          company: {
            name: cached?.company_name || companyNameFromDomain(normalizedDomain),
            website: `https://${normalizedDomain}`,
          },
          contacts: cachedContacts.slice(0, parsed.data.limit),
        }
      : await mockProvider.searchDomain({
          domain: normalizedDomain,
          limit: parsed.data.limit,
        });

    if (!cachedContacts) {
      const { error: insertCacheError } = await supabase
        .from("contacts_cache")
        .upsert(
          {
            domain: normalizedDomain,
            company_name: providerResult.company.name,
            contact_data: providerResult.contacts,
            last_verified_at: new Date().toISOString(),
          },
          { onConflict: "domain" },
        );

      if (insertCacheError) {
        throw insertCacheError;
      }
    }

    const creditsRemaining = await deductCredits({
      userId: auth.user_id,
      reason: `domain-search:${normalizedDomain}`,
      endpoint: ENDPOINT,
    });

    await logApiRequest({
      userId: auth.user_id,
      apiKeyId: auth.id,
      endpoint: ENDPOINT,
      domain: normalizedDomain,
      status: "success",
      creditsUsed: 1,
      responseTimeMs: Date.now() - startedAt,
    });

    return Response.json({
      success: true,
      domain: providerResult.domain,
      company: providerResult.company,
      contacts: providerResult.contacts,
      meta: {
        credits_used: 1,
        credits_remaining: creditsRemaining,
        results_count: providerResult.contacts.length,
        cached: Boolean(cachedContacts),
      },
    });
  } catch (error) {
    if (auth) {
      await logApiRequest({
        userId: auth.user_id,
        apiKeyId: auth.id,
        endpoint: ENDPOINT,
        domain: normalizedDomain,
        status: error instanceof ApiError ? error.code : "error",
        creditsUsed: 0,
        responseTimeMs: Date.now() - startedAt,
      });
    }

    return handleApiError(error);
  }
}
