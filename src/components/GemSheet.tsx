import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, Gauge, MessageCircleQuestion, Pill, Printer, Salad, Stethoscope, Target, TestTube } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { boxTone, hasDetail, splitAsk, splitItems, stepLabel, toneLegend } from "@/lib/gems";
import type { Gem, GemBox } from "@/lib/gems";
import { itemIsDraft, partIsDraft, partVisible } from "@/lib/topics";
import type { RoleId } from "@/lib/data";
import { BnfLinkChip, ExtLink, ReferenceStrip } from "./ExternalLinks";
import { GlossCard, type GlossColor } from "./GlossCard";
import { Emphasis } from "./Emphasis";
import { DraftBadge } from "./Topics";
import { Button } from "./ui/button";
import { Chip } from "./kit";
import { cn } from "@/lib/utils";

// Shared Quick Gem renderer, "skim first, tap for detail": a step strip, one card per box with
// 2–3 bullets visible, an accessible collapsed detail region (remaining bullets, why & exceptions,
// source), Expand all, and a print view with every region expanded (see styles.css). Collapsed regions use an
// inline display:none (not the hidden attribute, which Tailwind's preflight forces with a layered !important)
// so the print stylesheet can override it. Cards with draft governance (content-level release gate) render
// only in the educator view, with the draft badge; the references strip is links only and always shown.
const toneCls = { ok: "bg-success-soft text-success-strong", gold: "bg-warning-soft text-navy", warn: "bg-warning text-navy", alert: "bg-destructive text-destructive-foreground" };
const icons: Record<GemBox["icon"], LucideIcon> = { ask: MessageCircleQuestion, measure: Stethoscope, classify: Gauge, alert: AlertTriangle, tests: TestTube, target: Target, pill: Pill, lifestyle: Salad };
type Tone = ReturnType<typeof boxTone>;
/** Purposeful colour mapped to existing theme tokens and gloss surfaces. */
const toneStyle: Record<Tone, { gloss: GlossColor; badge: string; dot: string }> = {
  neutral: { gloss: "blue", badge: "bg-primary text-primary-foreground", dot: "bg-primary" },
  do: { gloss: "emerald", badge: "bg-success text-success-foreground", dot: "bg-success" },
  check: { gloss: "gold", badge: "bg-warning text-navy", dot: "bg-warning" },
  refer: { gloss: "red", badge: "bg-destructive text-destructive-foreground", dot: "bg-destructive" },
};

const List = ({ items }: { items: string[] }) => <ul className="space-y-1 text-base leading-snug">{items.map((i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden /><span><Emphasis text={i} /></span></li>)}</ul>;
const dotCls = { primary: "bg-primary", warning: "bg-warning", success: "bg-success" } as const;
const Note = ({ text }: { text?: string }) => (text ? <p className="mt-2 text-xs text-muted-foreground"><Emphasis text={text} /></p> : null);

/** What a box shows before "Show detail": 2–3 bullets, or the whole table for threshold tables. */
function BoxSummary({ b }: { b: GemBox }) {
  if (b.kind === "ask" && b.ask) return <div className="grid gap-3 sm:grid-cols-3">{splitAsk(b).map((a) => <div key={a.heading}><p className="mb-1 text-xs font-bold uppercase text-primary">{a.heading}</p><List items={a.shown} /></div>)}</div>;
  if (b.kind === "list" && b.items) return <><List items={splitItems(b).shown} /><Note text={b.note} /></>;
  if (b.kind === "stageTable" && b.stages && b.stageCols) return (
    <div className="space-y-1.5" role="table" aria-label={b.stageLabel ?? b.title}>
      <div role="row" className="grid grid-cols-[90px_1fr_1fr] gap-2 text-xs font-bold text-muted-foreground"><span role="columnheader">{b.stageCols[0]}</span><span role="columnheader">{b.stageCols[1]}</span><span role="columnheader">{b.stageCols[2]}</span></div>
      {b.stages.map((s) => <div role="row" key={s.label} className="grid grid-cols-[90px_1fr_1fr] items-center gap-2 text-sm"><span role="cell" className={`rounded-full px-2 py-0.5 text-center text-xs font-bold ${toneCls[s.tone]}`}>{s.label}</span><span role="cell">{s.clinic}</span><span role="cell">{s.home}</span></div>)}
    </div>
  );
  if (b.kind === "whoDrug" && b.whoDrug) return (
    <>
      <ul className="space-y-1.5 text-sm">{b.whoDrug.map((f) => <li key={f.who} className="rounded-lg bg-card/80 px-3 py-1.5"><span className="font-semibold text-navy">{f.who}</span> → <Emphasis text={f.drug} /></li>)}</ul>
      <Note text={b.note} />
    </>
  );
  if (b.kind === "drugs" && b.drugs) return (
    <><ul className="space-y-2">{b.drugs.map((d) => (
      <li key={d.label} className="flex flex-wrap items-center gap-x-3 gap-y-1"><BnfLinkChip href={d.href} text={d.label} /><span className="text-sm"><Emphasis text={d.when} /></span></li>
    ))}</ul><Note text={b.note} /></>
  );
  if (b.kind === "targetTable" && b.targets && b.targetCols) return (
    <table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>{b.targetCols[0]}</th><th>{b.targetCols[1]}</th><th>{b.targetCols[2]}</th></tr></thead>
      <tbody>{b.targets.map((t) => <tr key={t.who}><td className="py-1 font-semibold text-navy">{t.who}</td><td>{t.clinic}</td><td>{t.home}</td></tr>)}</tbody></table>
  );
  return null;
}

/** The collapsed region: remaining bullets, "why & exceptions" and the per-box source. */
function BoxDetail({ b }: { b: GemBox }) {
  const more = splitItems(b).more;
  const ask = splitAsk(b).filter((a) => a.more.length > 0);
  return (
    <div className="space-y-2 border-t pt-2">
      {more.length > 0 && <List items={more} />}
      {ask.length > 0 && <div className="grid gap-3 sm:grid-cols-3">{ask.map((a) => <div key={a.heading}><p className="mb-1 text-xs font-bold uppercase text-primary">{a.heading}</p><List items={a.more} /></div>)}</div>}
      {b.detail && b.detail.length > 0 && <div><p className="mb-1 text-xs font-bold uppercase text-primary">Why &amp; exceptions</p><List items={b.detail} /></div>}
      {b.table && <table className="w-full text-sm" aria-label={b.table.label}>
        <thead><tr className="text-left text-xs text-muted-foreground">{b.table.cols.map((c, i) => <th key={c} className={cn("py-1", i < b.table!.cols.length - 1 && "pr-2")}>{c}</th>)}</tr></thead>
        <tbody>{b.table.rows.map((r) => (
          <tr key={r.cells[0]} className="border-t align-top">{r.cells.map((c, i) => (
            <td key={i} className={cn("py-1.5", i < r.cells.length - 1 && "pr-2", i === 0 && "font-semibold text-navy")}>
              {i === 0 && r.dot ? <span className="inline-flex items-center gap-1.5"><span className={cn("size-2.5 shrink-0 rounded-full", dotCls[r.dot])} aria-hidden />{c}</span> : c}
            </td>
          ))}</tr>
        ))}</tbody>
      </table>}
      {b.links && b.links.length > 0 && <p className="flex flex-wrap gap-x-3 text-sm" data-gem-links>{b.links.map((l) => <ExtLink key={l.url} href={l.url}>{l.label}</ExtLink>)}</p>}
      {b.source && <p className="text-xs text-muted-foreground" data-gem-source>{b.source}</p>}
    </div>
  );
}

function Box({ b, n, open, onToggle }: { b: GemBox; n: number; open: boolean; onToggle: () => void }) {
  const Icon = icons[b.icon];
  const tone = boxTone(b);
  const st = toneStyle[tone];
  const detail = hasDetail(b);
  return (
    <GlossCard id={`gem-box-${n}`} color={st.gloss} data-gem-tone={tone} aria-labelledby={`gem-box-${n}-title`} className="break-inside-avoid scroll-mt-4 p-4">
      <h2 id={`gem-box-${n}-title`} tabIndex={-1} className="mb-2 flex items-center gap-2 text-base font-extrabold text-navy">
        <span className={`grid size-8 shrink-0 place-items-center rounded-full ${st.badge}`}><Icon className="size-4" aria-hidden /></span>
        <span className="text-xs font-bold text-muted-foreground">{n}</span>{b.title}
      </h2>
      {partIsDraft(b) && <DraftBadge className="mb-2" />}
      <BoxSummary b={b} />
      {detail && <>
        <button type="button" data-gem-toggle aria-expanded={open} aria-controls={`gem-box-${n}-detail`} onClick={onToggle}
          className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-full px-1 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
          {b.detailLabel ? (open ? `Hide ${b.detailLabel.toLowerCase()}` : b.detailLabel) : open ? "Hide detail" : b.detail?.length ? "Why & exceptions" : "Show detail"}
        </button>
        <div id={`gem-box-${n}-detail`} role="region" aria-label={`${b.title}: detail`} data-gem-detail data-open={open} style={open ? undefined : { display: "none" }} className="mt-1">
          <BoxDetail b={b} />
        </div>
      </>}
    </GlossCard>
  );
}

/** `role` decides which gated cards show; it defaults to the learner view so nothing draft leaks by default. */
export function GemSheet({ g, role = "learner" }: { g: Gem; role?: RoleId }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const boxes = g.boxes.filter((b) => partVisible(b, role));
  const expandable = boxes.flatMap((b, i) => (hasDetail(b) ? [i] : []));
  const allOpen = expandable.length > 0 && expandable.every((i) => open.has(i));
  const toggle = (i: number) => setOpen((o) => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const goTo = (n: number) => { const el = document.getElementById(`gem-box-${n}`); el?.scrollIntoView?.({ block: "start", behavior: "smooth" }); el?.querySelector<HTMLElement>("h2")?.focus?.(); };
  return (
    <div className="quick-gem-page mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost"><Link to="/library"><ArrowLeft /> Library</Link></Button>
        <div className="flex flex-wrap gap-2">
          {expandable.length > 0 && <Button variant="outline" aria-controls={expandable.map((i) => `gem-box-${i + 1}-detail`).join(" ")} onClick={() => setOpen(allOpen ? new Set() : new Set(expandable))}>
            {allOpen ? <><ChevronsDownUp /> Collapse all</> : <><ChevronsUpDown /> Expand all</>}
          </Button>}
          <Button onClick={() => window.print()}><Printer /> Print one-pager</Button>
        </div>
      </div>
      <header className="mb-3 rounded-2xl bg-navy p-5 text-navy-foreground">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">Quick Gem · {g.minutes}-minute read</p>
        <h1 className="text-2xl font-extrabold text-navy-foreground sm:text-3xl">{g.title}</h1>
        <p className="text-sm opacity-90">{g.subtitle}</p>
        {itemIsDraft(g) && <DraftBadge className="mt-2" />}
      </header>
      <nav aria-label="Steps on this sheet" className="mb-2">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm" data-gem-steps>
          {boxes.map((b, i) => (
            <li key={b.title} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />}
              <button type="button" onClick={() => goTo(i + 1)} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border bg-card px-2.5 py-0.5 font-semibold text-navy hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className={`size-2 rounded-full ${toneStyle[boxTone(b)].dot}`} aria-hidden />{stepLabel(b)}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <ul aria-label="Colour key" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {toneLegend.map((t) => <li key={t.tone} className="inline-flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${toneStyle[t.tone].dot}`} aria-hidden />{t.label}</li>)}
        <li className="print:hidden">Tap a card for detail and sources</li>
      </ul>
      <div className="grid gap-3 md:grid-cols-2">
        {boxes.map((b, i) => <Box key={b.title} b={b} n={i + 1} open={open.has(i)} onToggle={() => toggle(i)} />)}
      </div>
      {g.references && g.references.length > 0 && <ReferenceStrip refs={g.references} className="break-inside-avoid" />}
      <footer className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Chip>{g.reviewed}</Chip>
        {g.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-primary underline">{s.label}</a>)}
        <span>Educational support, not a substitute for clinical judgement.</span>
      </footer>
    </div>
  );
}
