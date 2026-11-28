import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

// Shared external-link pieces (BNF dose chips, reference link cards). Everything opens the publisher's
// original in a new tab; we link to NHS England / NICE / BNF rather than copying their content.

export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ExtLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn("inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-2 hover:underline", focusRing, className)}>
      {children}<ExternalLink className="size-3.5 shrink-0" aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** A drug + dose chip that opens the BNF page. */
export function BnfLinkChip({ href, text, id }: { href: string; text: string; id?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" data-bnf-chip={id ?? text} aria-label={`${text}: BNF page (opens in a new tab)`}
      className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-bold text-success-strong ring-1 ring-success/30 hover:ring-success", focusRing)}>
      {text}<span className="text-xs font-semibold opacity-80">BNF</span><ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

export interface ReferenceLink { id: string; label: string; publisher: string; note: string; url: string }

/** "Official visuals & references": link cards that open in a new tab. */
export function ReferenceStrip({ refs, title = "Official visuals & references", className }: { refs: ReferenceLink[]; title?: string; className?: string }) {
  return (
    <section aria-labelledby="refs-title" data-reference-strip className={cn("mt-4", className)}>
      <h2 id="refs-title" className="mb-2 text-base font-extrabold text-navy">{title}</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {refs.map((r) => (
          <li key={r.id}>
            <a href={r.url} target="_blank" rel="noreferrer" data-ref={r.id} className={cn("card-surface flex min-h-11 items-start gap-3 p-3 hover:border-primary", focusRing)}>
              <ExternalLink className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-navy">{r.label}</span>
                <span className="block text-xs text-muted-foreground">{r.publisher} · {r.note}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
