import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function logApiRequest({
  userId,
  apiKeyId,
  endpoint,
  domain,
  status,
  creditsUsed,
  responseTimeMs,
}: {
  userId: string;
  apiKeyId: string;
  endpoint: string;
  domain?: string | null;
  status: string;
  creditsUsed: number;
  responseTimeMs: number;
}) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("search_logs").insert({
    user_id: userId,
    api_key_id: apiKeyId,
    endpoint,
    domain: domain ?? null,
    status,
    credits_used: creditsUsed,
    response_time_ms: responseTimeMs,
  });

  if (error) {
    console.error("Failed to log API request", error);
  }
}

export async function getRecentUsageCount(userId: string) {
  const supabase = getSupabaseAdmin();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const { count, error } = await supabase
    .from("search_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since.toISOString());

  if (error) {
    throw error;
  }

  return count ?? 0;
}
