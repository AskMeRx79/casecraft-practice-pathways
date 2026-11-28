import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, RotateCcw, Salad } from "lucide-react";
import { useApp } from "@/lib/store";
import { treeHelpers, type NavChecklist, type NavQuestion, type NavRecommendation } from "@/lib/navigator";
import { navigatorIsDraft, navigatorVisible, type Navigator } from "@/lib/navigators";
import { partIsDraft, partVisible, topicVisible } from "@/lib/topics";
import type { RoleId } from "@/lib/data";
import { cn } from "@/lib/utils";
import { GlossCard } from "../GlossCard";
import { Emphasis } from "../Emphasis";
import { Disclosure } from "../Disclosure";
import { BnfLinkChip, ExtLink, focusRing } from "../ExternalLinks";
import { CasesBreadcrumb, DraftBadge, NotAvailable } from "../Topics";
import { Button } from "../ui/button";

// Shared "Help me decide" renderer for every topic (/practicelab/<topic>/help-me-decide): the whole pathway
// as a slim map, and one decision at a time in the main card. History is a list of visited node ids, so
// Back, Start again and map jumps are trivial. The tree and its release state come from src/lib/navigators.ts.

/** Route-level gate: waits for saved state (the role), then shows the navigator only where it is visible. */
export function NavigatorGate({ navigator, children }: { navigator: Navigator; children: ReactNode }) {
  const { state, ready } = useApp();
  if (!ready) return <p className="py-8 text-muted-foreground">Loading…</p>;
  if (!navigatorVisible(navigator, state.role)) return <NotAvailable what={topicVisible(navigator.topic, state.role) ? "page" : "topic"} />;
  return <>{children}</>;
}

function NavigatorFrame({ n, children }: { n: Navigator; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl">
      <CasesBreadcrumb topic={n.topic} caseTitle="Help me decide" />
      <header className="mb-4 rounded-2xl bg-navy p-5 text-navy-foreground">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">{n.eyebrow}</p>
        <h1 className="text-2xl font-extrabold text-navy-foreground sm:text-3xl">Help me decide</h1>
        <p className="text-sm opacity-90">{n.intro}</p>
        {navigatorIsDraft(n) && <DraftBadge className="mt-2" />}
      </header>
      {children}
      <p className="mt-6 text-xs text-muted-foreground">Educational support, not a substitute for clinical judgement; check the BNF/SPC before prescribing. Fictional patients only.</p>
    </div>
  );
}

export function HelpMeDecide({ navigator: n }: { navigator: Navigator }) {
  const { state } = useApp();
  const tree = n.tree;
  const { getNode, jumpTo } = treeHelpers(tree);
  const [history, setHistory] = useState<string[]>([tree.start]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const node = getNode(history[history.length - 1]!)!;
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } heading.current?.focus(); }, [history]);

  const go = (to: string, answerLabel?: string) => {
    if (answerLabel) setAnswers((a) => ({ ...a, [node.id]: answerLabel }));
    setHistory((h) => [...h, to]);
  };
  const back = () => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));
  const restart = () => { setHistory([tree.start]); setAnswers({}); };
  const jump = (stage: string) => { const h = jumpTo(history, stage); if (h) setHistory(h); };
  const visitedStages = new Set(history.map((id) => getNode(id)!.stage));

  return (
    <NavigatorFrame n={n}>
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <nav aria-label="Pathway map" className="md:sticky md:top-4 md:self-start">
          <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-1" data-nav-map>
            {tree.stages.map((s, i) => {
              const current = node.stage === s.id;
              const visited = visitedStages.has(s.id);
              const reachable = Boolean(jumpTo(history, s.id));
              return (
                <li key={s.id} className="relative">
                  <button type="button" disabled={!reachable} aria-current={current ? "step" : undefined} data-stage={s.id} onClick={() => jump(s.id)}
                    className={cn("flex min-h-11 w-full items-center gap-2 rounded-xl border bg-card px-2.5 py-1.5 text-left text-sm font-semibold text-navy hover:border-primary disabled:cursor-not-allowed disabled:opacity-50", focusRing,
                      current && "border-primary bg-primary text-primary-foreground hover:border-primary", !current && visited && "border-primary/40 bg-primary-soft")}>
                    <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold", current ? "bg-primary-foreground text-primary" : visited ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                      {visited && !current ? <Check className="size-3.5" aria-hidden /> : i + 1}
                    </span>
                    <span className="min-w-0">{s.label}{visited && !current && <span className="sr-only"> (visited)</span>}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {tree.mapHint && <p className="mt-2 hidden text-xs text-muted-foreground md:block">{tree.mapHint}</p>}
        </nav>
        <div className="min-w-0">
          {node.kind === "question"
            ? <QuestionCard q={node} headingRef={heading} onAnswer={(next, label) => go(next, label)} />
            : <RecommendationCard r={node} role={state.role} headingRef={heading} onNext={(to) => go(to)} />}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={back} disabled={history.length === 1}><ArrowLeft /> Back</Button>
            <Button variant="ghost" className="min-h-11" onClick={restart}><RotateCcw /> Start again</Button>
          </div>
          {history.length > 1 && (
            <section aria-labelledby="trail-title" className="mt-3 text-sm">
              <h2 id="trail-title" className="text-xs font-bold uppercase text-muted-foreground">Your answers</h2>
              <ol className="mt-1 space-y-0.5">
                {history.slice(0, -1).map((id, i) => { const q = getNode(id)!; return q.kind === "question" && answers[id] ? <li key={`${id}-${i}`}><span className="text-muted-foreground">{q.prompt}</span> <strong className="text-navy">{answers[id]}</strong></li> : null; })}
              </ol>
            </section>
          )}
          <section aria-labelledby="official-title" className="mt-4 rounded-xl border border-dashed p-3">
            <h2 id="official-title" className="text-sm font-extrabold text-navy">See the official visual</h2>
            <div className="flex flex-wrap gap-x-4 text-sm">
              {tree.officialVisuals.map((v) => <ExtLink key={v.url} href={v.url}>{v.label}</ExtLink>)}
            </div>
          </section>
        </div>
      </div>
    </NavigatorFrame>
  );
}

type HeadingRef = React.RefObject<HTMLHeadingElement | null>;

/** "Order → Looking for" rows (e.g. the target organ damage work-up); collapsed where it is only a reminder. */
function ChecklistPanel({ c, id }: { c: NavChecklist; id: string }) {
  const body = (
    <div data-nav-checklist className="mt-2 rounded-xl border bg-card p-3 text-sm">
      {!c.collapsed && <p className="font-bold text-navy">{c.title}</p>}
      {c.intro && <p className="mt-0.5 text-muted-foreground"><Emphasis text={c.intro} /></p>}
      <ul className="mt-2 divide-y">
        {c.rows.map((row) => (
          <li key={row.test} className="grid gap-x-3 gap-y-0.5 py-1.5 sm:grid-cols-[minmax(9rem,14rem)_1fr]">
            <span className="font-semibold text-navy"><Emphasis text={row.test} /></span>
            <span><span className="sr-only">Looking for: </span><Emphasis text={row.lookFor} /></span>
          </li>
        ))}
      </ul>
      {c.footnote && <p className="mt-2 text-xs"><Emphasis text={c.footnote} /></p>}
      <p className="mt-1 text-xs text-muted-foreground">Based on {c.source}</p>
    </div>
  );
  if (!c.collapsed) return <div className="mt-3">{body}</div>;
  return <Disclosure id={id} label={c.title} openLabel={`Hide: ${c.title}`}>{body}</Disclosure>;
}

function QuestionCard({ q, headingRef, onAnswer }: { q: NavQuestion; headingRef: HeadingRef; onAnswer: (next: string, label: string) => void }) {
  return (
    <GlossCard color="blue" data-nav-node={q.id} aria-labelledby="nav-q" className="p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-primary">Question</p>
      <h2 id="nav-q" ref={headingRef} tabIndex={-1} className="text-2xl font-extrabold text-navy focus:outline-none">{q.prompt}</h2>
      {q.help && <p className="mt-1 text-sm text-muted-foreground">{q.help}</p>}
      {q.checklist && <ChecklistPanel c={q.checklist} id={`list-${q.id}`} />}
      <div className={cn("mt-4 grid gap-2", q.answers.length > 2 ? "sm:grid-cols-2" : "grid-cols-2")}>
        {q.answers.map((a) => (
          <button key={a.id} type="button" data-answer={a.id} onClick={() => onAnswer(a.next, a.label)}
            className={cn("flex min-h-14 flex-col items-start justify-center rounded-xl border-2 bg-card px-4 py-2 text-left hover:border-primary hover:bg-primary-soft", focusRing)}>
            <span className="text-lg font-extrabold text-navy">{a.label}</span>
            {a.hint && <span className="text-xs text-muted-foreground">{a.hint}</span>}
          </button>
        ))}
      </div>
    </GlossCard>
  );
}

function RecommendationCard({ r, role, headingRef, onNext }: { r: NavRecommendation; role: RoleId; headingRef: HeadingRef; onNext: (to: string) => void }) {
  const refer = /\*\*refer\*\*/i.test(r.action);
  const lifestyle = r.lifestyle && partVisible(r.lifestyle, role) ? r.lifestyle : undefined;
  return (
    <GlossCard color={refer ? "red" : "emerald"} data-nav-node={r.id} aria-labelledby="nav-r" className="p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-success-strong">Recommendation</p>
      <h2 id="nav-r" ref={headingRef} tabIndex={-1} className="text-xl font-semibold leading-snug text-navy focus:outline-none"><Emphasis text={r.action} /></h2>
      {r.drugs && r.drugs.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.drugs.map((d) => <BnfLinkChip key={d.id} id={d.id} href={d.href} text={d.text} />)}</div>}
      {r.drugNote && <p className="mt-1 text-xs text-muted-foreground"><Emphasis text={r.drugNote} /></p>}
      <div className="mt-3 flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-sm">
        <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
        <p><span className="font-bold text-navy">Check: </span><Emphasis text={r.check} /></p>
      </div>
      {r.checklist && <ChecklistPanel c={r.checklist} id={`list-${r.id}`} />}
      {lifestyle && (
        <div className="mt-2 flex items-start gap-2 rounded-xl bg-success-soft p-3 text-sm" data-nav-lifestyle>
          <Salad className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
          <div>
            <p><Emphasis text={lifestyle.text} /> <span className="text-xs text-muted-foreground">({lifestyle.source})</span></p>
            {partIsDraft(lifestyle) && <DraftBadge className="mt-1" />}
          </div>
        </div>
      )}
      <Disclosure id={`why-${r.id}`} label="Why & exceptions" openLabel="Hide why & exceptions">
        <ul className="list-disc space-y-1 pl-5 text-sm">{r.why.map((w) => <li key={w}><Emphasis text={w} /></li>)}</ul>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs">{r.sources.map((s) => <ExtLink key={s.id} href={s.url}>{s.label}</ExtLink>)}</p>
      </Disclosure>
      {r.next && <Button className="mt-2 min-h-11" onClick={() => onNext(r.next!.to)}>{r.next.label} <ArrowRight /></Button>}
    </GlossCard>
  );
}
