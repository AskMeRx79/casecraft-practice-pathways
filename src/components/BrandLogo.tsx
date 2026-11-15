import { cn } from "@/lib/utils";

/** Transparent outlined artwork, with a tailored blue treatment for navy surfaces. */
export function BrandLogo({ compact = false, surface = "light", className }: { compact?: boolean; surface?: "light" | "dark"; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center px-2 py-1", className)}>
      <img
        src={`/brand/flexylen-logo-${compact ? "icon" : "horizontal"}${surface === "dark" ? "-dark" : ""}.svg`}
        alt="Flexylen — Adaptive Clinical Intelligence"
        width={compact ? 124 : 548}
        height={compact ? 108 : 112}
        className={compact ? "h-12 w-auto" : "h-10 w-auto sm:h-11"}
      />
    </span>
  );
}