"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useActionState, useState } from "react";

import { authAction } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

type Mode = "login" | "signup";

export function LoginForm({
  defaultMode,
  initialError,
  initialMessage,
}: {
  defaultMode: Mode;
  initialError?: string;
  initialMessage?: string;
}) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [state, action, pending] = useActionState(authAction, undefined);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="grid grid-cols-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1">
        {(["login", "signup"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMode(item)}
            className={`h-10 rounded-lg text-sm font-semibold transition ${
              mode === item
                ? "bg-white text-zinc-950 shadow-sm"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {item === "login" ? "Log in" : "Sign up"}
          </button>
        ))}
      </div>

      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="mode" value={mode} />

        {mode === "signup" ? (
          <label className="block">
            <span className="text-sm font-medium text-zinc-700">Full name</span>
            <input
              name="full_name"
              autoComplete="name"
              className="mt-2 h-11 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              placeholder="Sarah Miller"
            />
          </label>
        ) : null}

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Email</span>
          <input
            required
            name="email"
            type="email"
            autoComplete="email"
            className="mt-2 h-11 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            placeholder="you@company.com"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Password</span>
          <input
            required
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            className="mt-2 h-11 w-full rounded-lg border border-zinc-200 px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            placeholder="At least 8 characters"
          />
        </label>

        {mode === "login" && initialError && !state?.error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {initialError}
          </p>
        ) : null}
        {state?.mode === mode && state?.error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
        {mode === "login" && initialMessage && !state?.error ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {initialMessage}
          </p>
        ) : null}
        {state?.mode === mode && state?.message ? (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {state.message}
          </p>
        ) : null}

        <Button className="w-full" type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {mode === "login" ? "Log in" : "Create account"}
          {!pending ? <ArrowRight className="h-4 w-4" /> : null}
        </Button>
      </form>
    </div>
  );
}
