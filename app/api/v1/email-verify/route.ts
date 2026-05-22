import { ApiError, handleApiError } from "@/lib/api/response";
import { authenticateApiRequest } from "@/lib/api-keys";
import { deductCredits, ensureCredits } from "@/lib/credits";
import { checkRateLimit } from "@/lib/rate-limit/in-memory";
import { logApiRequest } from "@/lib/usage/logs";
import {
  emailVerifySchema,
  getEmailDomain,
  verifyEmailAddress,
} from "@/lib/validation/email";

export const runtime = "nodejs";

const ENDPOINT = "/api/v1/email-verify";

export async function POST(request: Request) {
  const startedAt = Date.now();
  let auth:
    | {
        id: string;
        user_id: string;
      }
    | undefined;
  let emailDomain: string | undefined;

  try {
    auth = await authenticateApiRequest(request);

    const limit = checkRateLimit(`email-verify:${auth.id}`, 180, 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, "rate_limited", "Rate limit exceeded.", {
        reset_at: new Date(limit.resetAt).toISOString(),
      });
    }

    const payload = await request.json().catch(() => null);
    const parsed = emailVerifySchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "validation_error",
        "Request body must include a syntactically valid email.",
        parsed.error.flatten(),
      );
    }

    await ensureCredits(auth.user_id, 1);

    emailDomain = getEmailDomain(parsed.data.email);
    const verification = verifyEmailAddress(parsed.data.email);
    const creditsRemaining = await deductCredits({
      userId: auth.user_id,
      reason: `email-verify:${parsed.data.email}`,
      endpoint: ENDPOINT,
    });

    await logApiRequest({
      userId: auth.user_id,
      apiKeyId: auth.id,
      endpoint: ENDPOINT,
      domain: emailDomain,
      status: verification.status,
      creditsUsed: 1,
      responseTimeMs: Date.now() - startedAt,
    });

    return Response.json({
      success: true,
      email: parsed.data.email,
      status: verification.status,
      confidence: verification.confidence,
      checks: verification.checks,
      meta: {
        credits_used: 1,
        credits_remaining: creditsRemaining,
      },
    });
  } catch (error) {
    if (auth) {
      await logApiRequest({
        userId: auth.user_id,
        apiKeyId: auth.id,
        endpoint: ENDPOINT,
        domain: emailDomain,
        status: error instanceof ApiError ? error.code : "error",
        creditsUsed: 0,
        responseTimeMs: Date.now() - startedAt,
      });
    }

    return handleApiError(error);
  }
}
