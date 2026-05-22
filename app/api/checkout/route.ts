import { z } from "zod";

import { ApiError, handleApiError, jsonError } from "@/lib/api/response";
import { getAppUrl, hasStripeCheckoutEnv, hasSupabaseAdminEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getStripePriceId } from "@/lib/stripe/plans";
import { getStripe } from "@/lib/stripe/server";
import type { PlanId } from "@/lib/types";

export const runtime = "nodejs";

const checkoutSchema = z.object({
  plan: z.enum(["starter", "pro", "agency"]),
});

export async function POST(request: Request) {
  try {
    if (!hasSupabaseAdminEnv()) {
      throw new ApiError(
        503,
        "configuration_error",
        "Supabase server credentials are not configured.",
      );
    }

    if (!hasStripeCheckoutEnv()) {
      throw new ApiError(
        503,
        "configuration_error",
        "Stripe checkout is not fully configured.",
      );
    }

    const supabaseAuth = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabaseAuth.auth.getUser();

    if (!user) {
      return Response.json(
        { success: false, login_url: "/login" },
        { status: 401 },
      );
    }

    const payload = await request.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(payload);

    if (!parsed.success) {
      return jsonError(
        400,
        "validation_error",
        "Choose a paid plan: starter, pro, or agency.",
        parsed.error.flatten(),
      );
    }

    const stripe = getStripe();
    const admin = getSupabaseAdmin();
    const appUrl = getAppUrl();
    const plan = parsed.data.plan as Exclude<PlanId, "free">;
    const priceId = getStripePriceId(plan);

    const { data: existingSubscription } = await admin
      .from("subscriptions")
      .select("id, stripe_customer_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let customerId = existingSubscription?.stripe_customer_id as
      | string
      | null
      | undefined;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: {
          user_id: user.id,
        },
      });
      customerId = customer.id;

      await admin.from("subscriptions").insert({
        user_id: user.id,
        stripe_customer_id: customerId,
        plan,
        status: "checkout_pending",
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/pricing?checkout=cancelled`,
      allow_promotion_codes: true,
      metadata: {
        user_id: user.id,
        plan,
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          plan,
        },
      },
    });

    return Response.json({ success: true, url: session.url });
  } catch (error) {
    return handleApiError(error);
  }
}
