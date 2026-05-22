"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { PlanId } from "@/lib/types";

export function CheckoutButton({
  plan,
  label = "Upgrade",
  className,
}: {
  plan: Exclude<PlanId, "free">;
  label?: string;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await response.json()) as {
        url?: string;
        login_url?: string;
        error?: { message?: string };
      };

      if (response.status === 401 && data.login_url) {
        window.location.href = data.login_url;
        return;
      }

      if (!response.ok || !data.url) {
        throw new Error(data.error?.message || "Unable to start checkout.");
      }

      window.location.href = data.url;
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Unable to start checkout.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        className={className}
        onClick={startCheckout}
        disabled={loading}
        type="button"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {label}
        {!loading ? <ArrowRight className="h-4 w-4" /> : null}
      </Button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
