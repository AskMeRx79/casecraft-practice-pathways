import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { focusRing } from "./ExternalLinks";

/** Accessible show/hide button + region pair. */
export function Disclosure({ id, label, openLabel, children }: { id: string; label: string; openLabel?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={cn("mt-1 inline-flex min-h-11 items-center gap-1 rounded-full px-1 text-sm font-semibold text-primary hover:underline", focusRing)}>
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />{open ? (openLabel ?? "Hide") : label}
      </button>
      <div id={id} role="region" aria-label={label} style={open ? undefined : { display: "none" }} className="mt-1">{children}</div>
    </div>
  );
}
