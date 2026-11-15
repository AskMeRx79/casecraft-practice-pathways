import { cn } from "@/lib/utils";

/** Flat, outlined vector artwork; the light backing preserves blue contrast on navy. */
export function BrandLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-lg bg-card px-2 py-1", className)}>
      <img
        src={compact ? "/brand/flexylen-logo-icon.svg" : "/brand/flexylen-logo-horizontal.svg"}
        alt="Flexylen — Adaptive Clinical Intelligence"
        width={compact ? 124 : 548}
        height={compact ? 108 : 112}
        className={compact ? "h-12 w-auto" : "h-10 w-auto sm:h-11"}
      />
    </span>
  );
}