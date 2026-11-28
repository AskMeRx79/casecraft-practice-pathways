import { cn } from "@/lib/utils";
import { withBase } from "@/lib/base-path";

/** Transparent outlined artwork, with a tailored blue treatment for navy surfaces. */
export function BrandLogo({ compact = false, surface = "light", className }: { compact?: boolean; surface?: "light" | "dark"; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center px-2 py-1", className)}>
      <img
        src={withBase(`brand/flexylen-logo-${compact ? "icon" : "horizontal"}${surface === "dark" ? "-dark" : ""}.svg`)}
        alt="Flexylen — Adaptive Clinical Intelligence"
        width={compact ? 112 : 438}
        height={112}
        className={compact ? "h-12 w-auto" : "h-10 w-auto sm:h-11"}
      />
    </span>
  );
}