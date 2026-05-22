import type Stripe from "stripe";

import { ApiError, handleApiError, jsonError } from "@/lib/api/response";
import { getRequiredEnv, hasStripeWebhookEnv } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { grantCreditsOnce } from "@/lib/credits";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPlanFromStripePrice } from "@/lib/stripe/plans";
import { getStripe } from "@/lib/stripe/server";
import type { PlanId } from "@/lib/types";

export const runtime = "nodejs";

function unixToIso(value: number | null | undefined) {
  return value ? new Date(value * 1000).toISOString() : null;
}

function subscriptionPeriod(subscription: Stripe.Subscription) {
  const period = subscription as Stripe.Subscription & {
    current_period_start?: number;
    current_period_end?: number;
  };

  return {
    current_period_start: unixToIso(period.current_period_start),
    current_period_end: unixToIso(period.current_period_end),
  };
}

async function upsertSubscription(subscription: Stripe.Subscription) {
  const admin = getSupabaseAdmin();
  const priceId = subscription.items.data[0]?.price.id;
  const plan =
    getPlanFromStripePrice(priceId) ??
    PLANS[(subscription.metadata.plan as PlanId) || "free"] ??
    PLANS.free;
  const userId =
    subscription.metadata.user_id ||
    (await findUserIdForCustomer(subscription.customer));

  if (!userId) {
    return;
  }

  const period = subscriptionPeriod(subscription);
  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id:
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer.id,
      stripe_subscription_id: subscription.id,
      plan: plan.id,
      status: subscription.status,
      current_period_start: period.current_period_start,
      current_period_end: period.current_period_end,
    },
    { onConflict: "stripe_subscription_id" },
  );

  if (error) {
    throw error;
  }

  if (subscription.status === "active" || subscription.status === "trialing") {
    await grantCreditsOnce({
      userId,
      amount: plan.monthlyCredits,
      reason: `stripe:${subscription.id}:${period.current_period_start}`,
      endpoint: "stripe_webhook",
    });
  }
}

async function findUserIdForCustomer(customer: string | Stripe.Customer | Stripe.DeletedCustomer) {
  const customerId = typeof customer === "string" ? customer : customer.id;
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.user_id as string | undefined;
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return jsonError(400, "missing_signature", "Missing Stripe signature.");
  }

  if (!hasStripeWebhookEnv()) {
    return handleApiError(
      new ApiError(
        503,
        "configuration_error",
        "Stripe webhook handling is not fully configured.",
      ),
    );
  }

  const stripe = getStripe();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      getRequiredEnv("STRIPE_WEBHOOK_SECRET"),
    );
  } catch (error) {
    console.error(error);
    return jsonError(400, "invalid_signature", "Invalid Stripe signature.");
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;

        if (subscriptionId) {
          const subscription =
            await stripe.subscriptions.retrieve(subscriptionId);
          await upsertSubscription(subscription);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await upsertSubscription(event.data.object as Stripe.Subscription);
        break;
      }
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice & {
          subscription?: string | Stripe.Subscription | null;
        };
        const subscriptionId =
          typeof invoice.subscription === "string"
            ? invoice.subscription
            : invoice.subscription?.id;

        if (subscriptionId) {
          const subscription =
            await stripe.subscriptions.retrieve(subscriptionId);
          await upsertSubscription(subscription);
        }
        break;
      }
      default:
        break;
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error(error);
    return jsonError(500, "webhook_error", "Unable to process Stripe webhook.");
  }
}
