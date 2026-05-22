"use client";

import { Copy, KeyRound, RotateCcw, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import {
  regenerateApiKeyAction,
  revokeCurrentApiKeyAction,
  type ApiKeyActionState,
} from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";

const initialState: ApiKeyActionState = null;

export function ApiKeyManager({
  initialKeyPrefix,
}: {
  initialKeyPrefix?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [regenerateState, regenerateAction, regeneratePending] = useActionState(
    regenerateApiKeyAction,
    initialState,
  );
  const [revokeState, revokeAction, revokePending] = useActionState(
    revokeCurrentApiKeyAction,
    initialState,
  );

  const visiblePrefix = regenerateState?.keyPrefix ?? initialKeyPrefix;

  async function copyKey() {
    if (!regenerateState?.apiKey) {
      return;
    }

    await navigator.clipboard.writeText(regenerateState.apiKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-zinc-950">API key</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Full keys are shown once. Leadly stores only a SHA-256 hash.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={regenerateAction}>
            <Button
              type="submit"
              variant="secondary"
              disabled={regeneratePending}
            >
              <RotateCcw className="h-4 w-4" />
              {visiblePrefix ? "Regenerate" : "Generate"}
            </Button>
          </form>
          {visiblePrefix ? (
            <form action={revokeAction}>
              <Button type="submit" variant="danger" disabled={revokePending}>
                <Trash2 className="h-4 w-4" />
                Revoke
              </Button>
            </form>
          ) : null}
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-4 font-mono text-sm text-zinc-700">
        {visiblePrefix ? `${visiblePrefix}_************************` : "No active key"}
      </div>

      {regenerateState?.apiKey ? (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-900">
            {regenerateState.message}
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-sm text-zinc-950 ring-1 ring-emerald-200">
              {regenerateState.apiKey}
            </code>
            <Button type="button" variant="secondary" onClick={copyKey}>
              <Copy className="h-4 w-4" />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      ) : null}

      {regenerateState?.error || revokeState?.error ? (
        <p className="mt-4 text-sm text-red-600">
          {regenerateState?.error || revokeState?.error}
        </p>
      ) : null}
      {revokeState?.message ? (
        <p className="mt-4 text-sm text-zinc-600">{revokeState.message}</p>
      ) : null}
    </div>
  );
}
