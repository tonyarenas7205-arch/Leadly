import { createHash, randomBytes } from "crypto";

import { ApiError } from "@/lib/api/response";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { ApiKeyRecord } from "@/lib/types";

const API_KEY_PREFIX = "ldly";

export function hashApiKey(apiKey: string) {
  return createHash("sha256").update(apiKey).digest("hex");
}

export function generateApiKeyMaterial() {
  const visible = randomBytes(4).toString("hex");
  const secret = randomBytes(32).toString("base64url");
  const keyPrefix = `${API_KEY_PREFIX}_${visible}`;
  const apiKey = `${keyPrefix}_${secret}`;

  return {
    apiKey,
    keyHash: hashApiKey(apiKey),
    keyPrefix,
  };
}

export async function createApiKeyForUser(
  userId: string,
  name = "Default key",
  revokeExisting = true,
) {
  const supabase = getSupabaseAdmin();
  const material = generateApiKeyMaterial();

  if (revokeExisting) {
    const { error: revokeError } = await supabase
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("user_id", userId)
      .is("revoked_at", null);

    if (revokeError) {
      throw revokeError;
    }
  }

  const { data, error } = await supabase
    .from("api_keys")
    .insert({
      user_id: userId,
      key_hash: material.keyHash,
      key_prefix: material.keyPrefix,
      name,
    })
    .select("id, user_id, key_prefix, name")
    .single();

  if (error) {
    throw error;
  }

  return {
    apiKey: material.apiKey,
    record: data as ApiKeyRecord,
  };
}

export async function revokeApiKey(userId: string, apiKeyId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", apiKeyId);

  if (error) {
    throw error;
  }
}

export async function getActiveApiKeyForUser(userId: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, user_id, key_prefix, name, created_at, last_used_at")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function authenticateApiRequest(request: Request) {
  const apiKey = request.headers.get("x-api-key")?.trim();

  if (!apiKey) {
    throw new ApiError(
      401,
      "missing_api_key",
      "Provide a valid API key in the x-api-key header.",
    );
  }

  const supabase = getSupabaseAdmin();
  const keyHash = hashApiKey(apiKey);
  const { data, error } = await supabase
    .from("api_keys")
    .select("id, user_id, key_prefix, name")
    .eq("key_hash", keyHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new ApiError(401, "invalid_api_key", "The API key is invalid.");
  }

  await supabase
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);

  return data as ApiKeyRecord;
}
