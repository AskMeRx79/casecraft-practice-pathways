import { ExternalLink, ScrollText } from "lucide-react";
import { GUIDELINES_RELEASE, guidelinesByCondition } from "@/lib/guidelines";
import { isEducatorView } from "@/lib/topics";
import { useApp } from "@/lib/store";
import { DraftBadge } from "./Topics";
import { Panel } from "./kit";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** The guideline library: key recommendations by condition, with the NICE number, date and link. */
export function GuidelineLibrary() {
  const { state } = useApp();
  if (GUIDELINES_RELEASE.status !== "approved" && !isEducatorView(state.role)) return null;
  return (
    <Panel title="Guidelines · what each one recommends" icon={ScrollText} color="blue" className="mb-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">{GUIDELINES_RELEASE.status !== "approved" && <DraftBadge />}<p className="text-sm text-muted-foreground">Our short summaries of the recommendations the cases use, with the NICE number. Always check the guideline itself before acting.</p></div>
      <div className="space-y-5" data-guideline-library>{guidelinesByCondition().map(({ condition, items }) => (
        <section key={condition} aria-labelledby={`gl-${condition}`}>
          <h3 id={`gl-${condition}`} className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{condition}</h3>
          <ul className="space-y-2">{items.map((g) => (
            <li key={g.id}><details className="rounded-xl border bg-card p-3" data-guideline={g.id}>
              <summary className="cursor-pointer"><span className="font-bold text-navy">{g.publisher} {g.code}</span> · {g.title}<span className="block text-sm text-muted-foreground">Last updated {day(g.lastUpdated)} · checked {day(g.checked)}</span></summary>
              {g.latestChange && <p className="mt-2 rounded-lg bg-warning-soft p-2 text-sm" data-latest-change><span className="font-semibold">Latest change: </span>{g.latestChange}</p>}
              <ul className="mt-2 divide-y">{g.recommendations.map((x) => <li key={x.id} className="py-2 text-sm"><span className="font-semibold text-navy">{x.id} {x.topic}</span> <span className="text-muted-foreground">[{x.year}]</span><span className="block">{x.summary}</span></li>)}</ul>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1"><a className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline" href={g.url} target="_blank" rel="noopener noreferrer">Open {g.code} on the NICE website<ExternalLink className="size-3.5" aria-hidden /></a>{g.cks && <a className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline" href={g.cks.url} target="_blank" rel="noopener noreferrer" data-cks-link>CKS: {g.cks.title} (UK only)<ExternalLink className="size-3.5" aria-hidden /></a>}</p>
            </details></li>))}</ul>
        </section>))}</div>
    </Panel>
  );
}
