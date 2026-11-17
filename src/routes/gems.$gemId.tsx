import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, Gauge, MessageCircleQuestion, Pill, Printer, Stethoscope, Target, TestTube } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { getGem } from "@/lib/gems";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/kit";

export const Route = createFileRoute("/gems/$gemId")({
  loader: ({ params }) => { const gem = getGem(params.gemId); if (!gem) throw notFound(); return gem; },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.title ?? "Quick Gem"} – one-page Quick Gem | Flexylen` },
    { name: "description", content: `${loaderData?.subtitle ?? "Visual crib sheet"} for clinicians.` },
    { property: "og:title", content: `${loaderData?.title ?? "Quick Gem"} – Flexylen Quick Gem` },
    { property: "og:description", content: "A visual one-page crib sheet to use during a consultation." },
    { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" },
  ] }),
  notFoundComponent: () => <p className="p-6">Quick Gem not found. <Link to="/library" className="text-primary underline">Back to Library</Link></p>,
  component: GemPage,
});

const toneCls = { ok: "bg-success-soft text-success-strong", gold: "bg-warning-soft text-navy", warn: "bg-warning text-navy", alert: "bg-destructive text-destructive-foreground" };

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

function GemPage() {
  const g = Route.useLoaderData();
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
      </header>
      <div className="grid gap-3 md:grid-cols-2">
        <Box n={1} title="Ask" icon={MessageCircleQuestion}>
          <div className="grid gap-3 sm:grid-cols-3">{g.ask.map((a) => <div key={a.heading}><p className="mb-1 text-xs font-bold uppercase text-primary">{a.heading}</p><List items={a.items} /></div>)}</div>
        </Box>
        <Box n={2} title="Measure" icon={Stethoscope}><List items={g.measure} /><p className="mt-2 text-xs text-muted-foreground">Clinic ≥140/90 → confirm with ABPM (or HBPM if ABPM unsuitable).</p></Box>
        <Box n={3} title="Classify" icon={Gauge}>
          <div className="space-y-1.5" role="table" aria-label="Blood pressure stages">
            <div role="row" className="grid grid-cols-[90px_1fr_1fr] gap-2 text-xs font-bold text-muted-foreground"><span role="columnheader">Stage</span><span role="columnheader">Clinic</span><span role="columnheader">ABPM/HBPM avg</span></div>
            {g.stages.map((s) => <div role="row" key={s.label} className="grid grid-cols-[90px_1fr_1fr] items-center gap-2 text-sm"><span role="cell" className={`rounded-full px-2 py-0.5 text-center text-xs font-bold ${toneCls[s.tone]}`}>{s.label}</span><span role="cell">{s.clinic}</span><span role="cell">{s.home}</span></div>)}
          </div>
        </Box>
        <Box n={4} title="Same-day specialist referral" icon={AlertTriangle} alert><List items={g.redFlags} /></Box>
        <Box n={5} title="Check for organ damage" icon={TestTube}><List items={g.tests} /></Box>
        <Box n={6} title="When to treat" icon={Target}><List items={g.treatWhen} /></Box>
        <Box n={7} title="First step (without contraindications)" icon={Pill}>
          <ul className="space-y-1.5 text-sm">{g.firstStep.map((f) => <li key={f.who} className="rounded-lg bg-primary-soft px-3 py-1.5"><span className="font-semibold text-navy">{f.who}</span> → {f.drug}</li>)}</ul>
          <p className="mt-2 text-xs text-muted-foreground">Family origin is self-reported. Confirm doses with BNF.</p>
        </Box>
        <Box n={8} title="Targets" icon={Target}>
          <table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>Age</th><th>Clinic</th><th>ABPM/HBPM</th></tr></thead>
            <tbody>{g.targets.map((t) => <tr key={t.who}><td className="py-1 font-semibold text-navy">{t.who}</td><td>{t.clinic}</td><td>{t.home}</td></tr>)}</tbody></table>
        </Box>
      </div>
      <footer className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Chip tone="warn">{g.reviewed}</Chip>
        {g.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-primary underline">{s.label}</a>)}
        <span>Educational support, not a substitute for clinical judgement.</span>
      </footer>
    </div>
  );
}
