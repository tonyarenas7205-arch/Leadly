import { ApiError, handleApiError } from "@/lib/api/response";
import { authenticateApiRequest } from "@/lib/api-keys";
import { getCreditBalance, getCreditsUsedThisMonth } from "@/lib/credits";
import { getPlan } from "@/lib/plans";
import { checkRateLimit } from "@/lib/rate-limit/in-memory";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getRecentUsageCount } from "@/lib/usage/logs";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const auth = await authenticateApiRequest(request);

    const limit = checkRateLimit(`usage:${auth.id}`, 300, 60_000);
    if (!limit.allowed) {
      throw new ApiError(429, "rate_limited", "Rate limit exceeded.", {
        reset_at: new Date(limit.resetAt).toISOString(),
      });
    }

    const supabase = getSupabaseAdmin();
    const { data: subscription, error: subscriptionError } = await supabase
      .from("subscriptions")
      .select("plan, status, current_period_start, current_period_end")
      .eq("user_id", auth.user_id)
      .in("status", ["active", "trialing", "checkout_pending"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (subscriptionError) {
      throw subscriptionError;
    }

    const plan = getPlan(subscription?.plan);
    const [creditsRemaining, creditsUsedThisMonth, recentUsageCount] =
      await Promise.all([
        getCreditBalance(auth.user_id),
        getCreditsUsedThisMonth(auth.user_id),
        getRecentUsageCount(auth.user_id),
      ]);

    return Response.json({
      success: true,
      plan: {
        id: plan.id,
        name: plan.name,
        monthly_credits: plan.monthlyCredits,
        status: subscription?.status ?? "free",
      },
      credits_remaining: creditsRemaining,
      credits_used_this_month: creditsUsedThisMonth,
      recent_usage_count: recentUsageCount,
      api_key: {
        prefix: auth.key_prefix,
      },
      rate_limit: {
        limit_per_minute: 300,
        remaining: limit.remaining,
        reset_at: new Date(limit.resetAt).toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
