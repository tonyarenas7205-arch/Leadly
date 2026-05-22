"use server";

import { revalidatePath } from "next/cache";

import {
  createApiKeyForUser,
  getActiveApiKeyForUser,
  revokeApiKey,
} from "@/lib/api-keys";
import { requireCurrentUser } from "@/lib/auth/session";

export type ApiKeyActionState =
  | {
      apiKey?: string;
      keyPrefix?: string;
      message?: string;
      error?: string;
    }
  | null;

export async function regenerateApiKeyAction(
  _previousState: ApiKeyActionState,
): Promise<ApiKeyActionState> {
  void _previousState;

  try {
    const user = await requireCurrentUser();
    const result = await createApiKeyForUser(user.id, "Default key", true);

    revalidatePath("/dashboard");

    return {
      apiKey: result.apiKey,
      keyPrefix: result.record.key_prefix,
      message: "New API key generated. This is the only time it will be shown.",
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Unable to generate a new API key.",
    };
  }
}

export async function revokeCurrentApiKeyAction(
  _previousState: ApiKeyActionState,
): Promise<ApiKeyActionState> {
  void _previousState;

  try {
    const user = await requireCurrentUser();
    const activeKey = await getActiveApiKeyForUser(user.id);

    if (activeKey?.id) {
      await revokeApiKey(user.id, activeKey.id as string);
      revalidatePath("/dashboard");
    }

    return {
      message: "API key revoked.",
    };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Unable to revoke API key.",
    };
  }
}
