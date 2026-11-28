import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Gauge, MessageCircleQuestion, Pill, Printer, Stethoscope, Target, TestTube } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { getGem } from "@/lib/gems";
import type { GemBox } from "@/lib/gems";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/kit";
import { useApp } from "@/lib/store";
import { isDraftTopic, topicVisible } from "@/lib/topics";
import { DraftBadge } from "@/components/Topics";

export const Route = createFileRoute("/gems/$gemId")({
  loader: ({ params }) => { const gem = getGem(params.gemId); if (!gem) throw notFound(); return gem; },
  // Draft-topic Gems keep a generic title so nothing about them shows outside the educator view.
  head: ({ loaderData: data }) => { const loaderData = data?.topic && isDraftTopic(data.topic) ? undefined : data; return { meta: [
    { title: `${loaderData?.title ?? "Quick Gem"} – one-page Quick Gem | Flexylen` },
    { name: "description", content: `${loaderData?.subtitle ?? "Visual crib sheet"} for clinicians.` },
    { property: "og:title", content: `${loaderData?.title ?? "Quick Gem"} – Flexylen Quick Gem` },
    { property: "og:description", content: "A visual one-page crib sheet to use during a consultation." },
    { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" },
  ] }; },
  notFoundComponent: () => <p className="p-6">Quick Gem not found. <Link to="/library" className="text-primary underline">Back to Library</Link></p>,
  component: GemPage,
});

const toneCls = { ok: "bg-success-soft text-success-strong", gold: "bg-warning-soft text-navy", warn: "bg-warning text-navy", alert: "bg-destructive text-destructive-foreground" };
const icons: Record<GemBox["icon"], LucideIcon> = { ask: MessageCircleQuestion, measure: Stethoscope, classify: Gauge, alert: AlertTriangle, tests: TestTube, target: Target, pill: Pill };

function Box({ n, title, icon: Icon, children, alert }: { n: number; title: string; icon: LucideIcon; children: ReactNode; alert?: boolean }) {
  return (
    <section className={`rounded-2xl border p-4 break-inside-avoid ${alert ? "border-destructive/40 bg-destructive-soft" : "bg-card"}`}>
      <h2 className="mb-2 flex items-center gap-2 text-base font-extrabold text-navy">
        <span className={`grid size-8 place-items-center rounded-full ${alert ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}><Icon className="size-4" /></span>
        <span className="text-xs font-bold text-muted-foreground">{n}</span>{title}
      </h2>
      {children}
    </section>
  );
}
const List = ({ items }: { items: string[] }) => <ul className="space-y-1 text-base leading-snug">{items.map((i) => <li key={i} className="flex gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />{i}</li>)}</ul>;

function BoxBody({ b }: { b: GemBox }) {
  if (b.kind === "ask" && b.ask) return <div className="grid gap-3 sm:grid-cols-3">{b.ask.map((a) => <div key={a.heading}><p className="mb-1 text-xs font-bold uppercase text-primary">{a.heading}</p><List items={a.items} /></div>)}</div>;
  if (b.kind === "list" && b.items) return <><List items={b.items} />{b.note && <p className="mt-2 text-xs text-muted-foreground">{b.note}</p>}{b.source && <p className="mt-2 text-xs text-muted-foreground" data-gem-source>{b.source}</p>}</>;
  if (b.kind === "stageTable" && b.stages && b.stageCols) return (
    <div className="space-y-1.5" role="table" aria-label={b.stageLabel ?? b.title}>
      <div role="row" className="grid grid-cols-[90px_1fr_1fr] gap-2 text-xs font-bold text-muted-foreground"><span role="columnheader">{b.stageCols[0]}</span><span role="columnheader">{b.stageCols[1]}</span><span role="columnheader">{b.stageCols[2]}</span></div>
      {b.stages.map((s) => <div role="row" key={s.label} className="grid grid-cols-[90px_1fr_1fr] items-center gap-2 text-sm"><span role="cell" className={`rounded-full px-2 py-0.5 text-center text-xs font-bold ${toneCls[s.tone]}`}>{s.label}</span><span role="cell">{s.clinic}</span><span role="cell">{s.home}</span></div>)}
    </div>
  );
  if (b.kind === "whoDrug" && b.whoDrug) return (
    <>
      <ul className="space-y-1.5 text-sm">{b.whoDrug.map((f) => <li key={f.who} className="rounded-lg bg-primary-soft px-3 py-1.5"><span className="font-semibold text-navy">{f.who}</span> → {f.drug}</li>)}</ul>
      {b.note && <p className="mt-2 text-xs text-muted-foreground">{b.note}</p>}
    </>
  );
  if (b.kind === "targetTable" && b.targets && b.targetCols) return (
    <table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>{b.targetCols[0]}</th><th>{b.targetCols[1]}</th><th>{b.targetCols[2]}</th></tr></thead>
      <tbody>{b.targets.map((t) => <tr key={t.who}><td className="py-1 font-semibold text-navy">{t.who}</td><td>{t.clinic}</td><td>{t.home}</td></tr>)}</tbody></table>
  );
  return null;
}

function GemPage() {
  const g = Route.useLoaderData();
  const { state, ready } = useApp();
  // Draft-topic Gems render only in the educator view; learners see the normal not-found message.
  if (g.topic && isDraftTopic(g.topic)) {
    if (!ready) return <p className="p-6 text-muted-foreground">Loading…</p>;
    if (!topicVisible(g.topic, state.role)) return <p className="p-6">Quick Gem not found. <Link to="/library" className="text-primary underline">Back to Library</Link></p>;
  }
  return (
    <div className="quick-gem-page mx-auto max-w-6xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost"><Link to="/library"><ArrowLeft /> Library</Link></Button>
        <Button onClick={() => window.print()}><Printer /> Print one-pager</Button>
      </div>
      <header className="mb-4 rounded-2xl bg-navy p-5 text-navy-foreground">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">Quick Gem · {g.minutes}-minute read</p>
        <h1 className="text-2xl font-extrabold text-navy-foreground sm:text-3xl">{g.title}</h1>
        <p className="text-sm opacity-90">{g.subtitle}</p>
        {g.topic && isDraftTopic(g.topic) && <DraftBadge className="mt-2" />}
      </header>
      <div className="grid gap-3 md:grid-cols-2">
        {g.boxes.map((b, i) => <Box key={b.title} n={i + 1} title={b.title} icon={icons[b.icon]} alert={b.alert}><BoxBody b={b} /></Box>)}
      </div>
      <footer className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Chip>{g.reviewed}</Chip>
        {g.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-primary underline">{s.label}</a>)}
        <span>Educational support, not a substitute for clinical judgement.</span>
      </footer>
    </div>
  );
}
