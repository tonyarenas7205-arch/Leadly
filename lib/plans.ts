import type { PlanId } from "@/lib/types";

export type Plan = {
  id: PlanId;
  name: string;
  monthlyPrice: number;
  monthlyCredits: number;
  description: string;
  features: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    monthlyPrice: 0,
    monthlyCredits: 25,
    description: "Test Leadly and wire your first integration.",
    features: [
      "25 credits per month",
      "Mock provider in Phase 1",
      "API key authentication",
      "Docs and code examples",
    ],
  },
  starter: {
    id: "starter",
    name: "Starter",
    monthlyPrice: 19,
    monthlyCredits: 1000,
    description: "For lean sales and enrichment workflows.",
    features: [
      "1,000 credits per month",
      "Domain search API",
      "Email verification API",
      "Usage dashboard",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    monthlyPrice: 49,
    monthlyCredits: 5000,
    description: "For teams enriching CRM and outbound data.",
    features: [
      "5,000 credits per month",
      "Higher usage ceiling",
      "Priority Phase 2 provider support",
      "Suppression-ready data model",
    ],
  },
  agency: {
    id: "agency",
    name: "Agency",
    monthlyPrice: 149,
    monthlyCredits: 25000,
    description: "For agencies and high-volume B2B operations.",
    features: [
      "25,000 credits per month",
      "Multiple client workflows",
      "Scale-ready credit ledger",
      "Compliance-first foundation",
    ],
  },
};

export const PAID_PLAN_IDS = ["starter", "pro", "agency"] as const;

export function getPlan(planId: string | null | undefined) {
  if (planId && planId in PLANS) {
    return PLANS[planId as PlanId];
  }

  return PLANS.free;
}
