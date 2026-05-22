import { ApiError, handleApiError } from "@/lib/api/response";
import { getAppUrl, hasStripeSecretEnv, hasSupabaseAdminEnv } from "@/lib/env";
import { getStripe } from "@/lib/stripe/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    if (!hasSupabaseAdminEnv()) {
      throw new ApiError(
        503,
        "configuration_error",
        "Supabase server credentials are not configured.",
      );
    }

    if (!hasStripeSecretEnv()) {
      throw new ApiError(
        503,
        "configuration_error",
        "Stripe billing portal is not configured.",
      );
    }

    const supabaseAuth = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabaseAuth.auth.getUser();

    if (!user) {
      throw new ApiError(401, "unauthenticated", "Log in to manage billing.");
    }

    const admin = getSupabaseAdmin();
    const { data: subscription, error } = await admin
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .not("stripe_customer_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!subscription?.stripe_customer_id) {
      throw new ApiError(
        404,
        "missing_stripe_customer",
        "No Stripe customer is associated with this account yet.",
      );
    }

    const session = await getStripe().billingPortal.sessions.create({
      customer: subscription.stripe_customer_id as string,
      return_url: `${getAppUrl()}/dashboard`,
    });

    return Response.json({ success: true, url: session.url });
  } catch (error) {
    return handleApiError(error);
  }
}
