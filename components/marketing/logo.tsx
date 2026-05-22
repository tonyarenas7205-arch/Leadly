import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Leadly home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-sm font-bold text-white">
        L
      </span>
      <span className="text-lg font-semibold text-zinc-950">
        Leadly
      </span>
    </Link>
  );
}
