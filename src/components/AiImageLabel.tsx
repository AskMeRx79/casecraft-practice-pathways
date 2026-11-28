import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Small corner tag for AI-generated images (portraits, scene photos, mechanism illustrations).
 * Place inside a `relative` container that wraps the image. Real photographs (e.g. CDC PHIL) must
 * not use this; they keep their own source attribution.
 */
export function AiImageLabel({ kind = "image", className }: { kind?: "image" | "illustration"; className?: string }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute bottom-2 left-2 z-[2] inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm",
        className,
      )}
    >
      <Sparkles className="size-3" aria-hidden />
      AI-generated {kind}
    </span>
  );
}
