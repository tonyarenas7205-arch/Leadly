import { PLANS } from "@/lib/plans";
import type { PlanId } from "@/lib/types";

const planToEnv: Record<Exclude<PlanId, "free">, string> = {
  starter: "STRIPE_STARTER_PRICE_ID",
  pro: "STRIPE_PRO_PRICE_ID",
  agency: "STRIPE_AGENCY_PRICE_ID",
};

export function getStripePriceId(plan: Exclude<PlanId, "free">) {
  const envName = planToEnv[plan];
  const value = process.env[envName];

  if (!value) {
    throw new Error(`Missing required environment variable: ${envName}`);
  }

  return value;
}

export function getPlanFromStripePrice(priceId: string | null | undefined) {
  if (!priceId) {
    return null;
  }

  const match = Object.entries(planToEnv).find(
    ([, envName]) => process.env[envName] === priceId,
  );

  return match ? PLANS[match[0] as Exclude<PlanId, "free">] : null;
}
