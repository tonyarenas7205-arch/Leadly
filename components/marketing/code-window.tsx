import { cn } from "@/lib/utils";

export function CodeWindow({
  title,
  code,
  className,
  codeClassName,
}: {
  title: string;
  code: string;
  className?: string;
  codeClassName?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-zinc-200 bg-zinc-950 shadow-sm",
        "min-w-0 w-full",
        className,
      )}
    >
      <div className="flex h-11 items-center justify-between border-b border-white/10 px-4">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <span className="font-mono text-xs text-zinc-400">{title}</span>
      </div>
      <pre
        className={cn(
          "max-w-full overflow-auto p-5 text-sm leading-6 text-zinc-100",
          codeClassName,
        )}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
