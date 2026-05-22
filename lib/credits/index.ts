import { ApiError } from "@/lib/api/response";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function getCreditBalance(userId: string) {
  const supabase = getSupabaseAdmin();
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

export async function ensureCredits(userId: string, amount = 1) {
  const balance = await getCreditBalance(userId);

  if (balance < amount) {
    throw new ApiError(
      402,
      "insufficient_credits",
      "Your account does not have enough credits for this request.",
      { credits_remaining: balance },
    );
  }

  return balance;
}

export async function deductCredits({
  userId,
  amount = 1,
  reason,
  endpoint,
}: {
  userId: string;
  amount?: number;
  reason: string;
  endpoint: string;
}) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("spend_credit", {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
    p_endpoint: endpoint,
  });

  if (error) {
    throw error;
  }

  if (typeof data !== "number") {
    throw new Error("Credit deduction did not return a balance.");
  }

  if (data < 0) {
    throw new ApiError(
      402,
      "insufficient_credits",
      "Your account does not have enough credits for this request.",
      { credits_remaining: Math.max(0, data) },
    );
  }

  return data;
}

export async function grantCreditsOnce({
  userId,
  amount,
  reason,
  endpoint = "stripe",
}: {
  userId: string;
  amount: number;
  reason: string;
  endpoint?: string;
}) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("credit_ledger").insert({
    user_id: userId,
    amount,
    reason,
    endpoint,
  });

  if (error) {
    if (error.code === "23505") {
      return false;
    }

    throw error;
  }

  return true;
}

export async function getCreditsUsedThisMonth(userId: string) {
  const supabase = getSupabaseAdmin();
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("credit_ledger")
    .select("amount")
    .eq("user_id", userId)
    .lt("amount", 0)
    .gte("created_at", start.toISOString());

  if (error) {
    throw error;
  }

  return Math.abs(
    (data ?? []).reduce(
      (total, entry: { amount: number }) => total + entry.amount,
      0,
    ),
  );
}
