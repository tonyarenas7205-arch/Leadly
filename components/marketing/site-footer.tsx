import Link from "next/link";

import { Logo } from "@/components/marketing/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <Logo />
          <div className="flex flex-wrap gap-5 text-sm font-medium text-zinc-600">
            <Link href="/pricing" className="hover:text-zinc-950">
              Pricing
            </Link>
            <Link href="/docs" className="hover:text-zinc-950">
              Docs
            </Link>
            <Link href="/dashboard" className="hover:text-zinc-950">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-zinc-950">
              Login
            </Link>
          </div>
        </div>
        <p className="max-w-3xl text-sm leading-6 text-zinc-500">
          Leadly is for lawful B2B use. Leadly does not provide personal emails
          and does not scrape private or password-protected data. Users are
          responsible for their own outreach compliance.
        </p>
      </div>
    </footer>
  );
}
