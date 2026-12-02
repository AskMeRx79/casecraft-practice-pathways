import { ExternalLink } from "lucide-react";
import { type EvidenceUpdate, visibleUpdates } from "@/lib/evidence-updates";
import { findCase, topicOf } from "@/lib/case-list";
import { isEducatorView } from "@/lib/topics";
import { useApp } from "@/lib/store";
import { CaseLink, DraftBadge } from "./Topics";
import { Chip } from "./kit";

const month = (ym: string) => new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/** One evidence update: what it found, what it means in practice, and the link to the source. */
export function EvidenceUpdateCard({ update: u }: { update: EvidenceUpdate }) {
  return (
    <li className="rounded-xl border bg-card p-4" data-evidence-update={u.id}>
      <div className="flex flex-wrap items-center gap-2"><Chip tone={u.kind === "Safety alert" ? "alert" : "primary"}>{u.kind}</Chip><Chip>{u.source}</Chip><Chip>{month(u.published)}</Chip>{u.status === "draft" && <DraftBadge />}</div>
      <h3 className="mt-2 text-lg font-bold">{u.title}</h3>
      <p className="mt-1 text-sm">{u.summary}</p>
      <p className="mt-2 rounded-lg bg-primary-soft p-2 text-sm"><span className="font-bold text-navy">In practice: </span>{u.practice}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <a className="inline-flex items-center gap-1 font-semibold text-primary underline" href={u.url} target="_blank" rel="noopener noreferrer">Source<ExternalLink className="size-3.5" aria-hidden /></a>
        {u.cases.map((id) => { const c = findCase(id); return c ? <CaseLink key={id} topic={topicOf(id)} caseId={id} className="text-primary underline">{c.title}</CaseLink> : null; })}
      </div>
    </li>
  );
}

/** The weekly evidence feed. Works offline: only the source links need a connection. */
export function EvidenceUpdates({ drugId, heading = "Evidence updates" }: { drugId?: string; heading?: string }) {
  const { state } = useApp();
  const list = visibleUpdates(isEducatorView(state.role)).filter((u) => !drugId || u.drugs.includes(drugId));
  if (list.length === 0) return null;
  return (
    <section className="mb-8" aria-label={heading} data-evidence-updates>
      <h2 className="text-xl font-bold">{heading}</h2>
      <p className="mb-3 text-sm text-muted-foreground">Pulled weekly from PubMed, MHRA and NICE. Our own short summaries, not the source text. Last pull: {new Date(`${list[0]!.added}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.</p>
      <ul className="grid gap-4 lg:grid-cols-2">{list.map((u) => <EvidenceUpdateCard key={u.id} update={u} />)}</ul>
    </section>
  );
}
