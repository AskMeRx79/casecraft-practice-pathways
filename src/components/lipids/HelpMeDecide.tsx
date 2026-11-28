import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, RotateCcw } from "lucide-react";
import { getNode, jumpTo, stages, START, type NavQuestion, type NavRecommendation, type StageId } from "@/lib/lipid-navigator";
import { lipidReferences } from "@/lib/lipid-drugs";
import { cn } from "@/lib/utils";
import { GlossCard } from "../GlossCard";
import { Emphasis } from "../Emphasis";
import { Button } from "../ui/button";
import { BnfChip, Disclosure, ExtLink, LipidFrame, focusRing } from "./LipidKit";

// Lipids "Help me decide" (/practicelab/lipids/help-me-decide): the lipid pathway navigator. The whole
// pathway as a slim map, and one decision at a time in the main card. History is a list of visited node
// ids, so Back, Start again and map jumps are trivial. Gated with the Lipids topic (TopicGate).

export function HelpMeDecide() {
  const [history, setHistory] = useState<string[]>([START]);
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
  const restart = () => { setHistory([START]); setAnswers({}); };
  const jump = (stage: StageId) => { const h = jumpTo(history, stage); if (h) setHistory(h); };
  const visitedStages = new Set(history.map((id) => getNode(id)!.stage));

  return (
    <LipidFrame eyebrow="Lipids · Pathway navigator" title="Help me decide" intro="The lipid pathway one decision at a time. The map shows where you are; tap a step to go back to it.">
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <nav aria-label="Pathway map" className="md:sticky md:top-4 md:self-start">
          <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-1" data-nav-map>
            {stages.map((s, i) => {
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
          <p className="mt-2 hidden text-xs text-muted-foreground md:block">Already on a statin? Tap “Check at 3 months”.</p>
        </nav>
        <div className="min-w-0">
          {node.kind === "question"
            ? <QuestionCard q={node} headingRef={heading} onAnswer={(next, label) => go(next, label)} />
            : <RecommendationCard r={node} headingRef={heading} onNext={(to) => go(to)} />}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={back} disabled={history.length === 1}><ArrowLeft /> Back</Button>
            <Button variant="ghost" className="min-h-11" onClick={restart}><RotateCcw /> Start again</Button>
          </div>
          {history.length > 1 && (
            <section aria-labelledby="trail-title" className="mt-3 text-sm">
              <h2 id="trail-title" className="text-xs font-bold uppercase text-muted-foreground">Your answers</h2>
              <ol className="mt-1 space-y-0.5">
                {history.slice(0, -1).map((id) => { const n = getNode(id)!; return n.kind === "question" && answers[id] ? <li key={id}><span className="text-muted-foreground">{n.prompt}</span> <strong className="text-navy">{answers[id]}</strong></li> : null; })}
              </ol>
            </section>
          )}
          <section aria-labelledby="official-title" className="mt-4 rounded-xl border border-dashed p-3">
            <h2 id="official-title" className="text-sm font-extrabold text-navy">See the official visual</h2>
            <div className="flex flex-wrap gap-x-4 text-sm">
              <ExtLink href={lipidReferences.nhseSummary.url}>NHS England lipid management summary</ExtLink>
              <ExtLink href={lipidReferences.aacPathway.url}>AAC pathway (v7)</ExtLink>
              <ExtLink href={lipidReferences.statinIntolerance.url}>Statin intolerance pathway</ExtLink>
            </div>
          </section>
        </div>
      </div>
    </LipidFrame>
  );
}

type HeadingRef = React.RefObject<HTMLHeadingElement | null>;

function QuestionCard({ q, headingRef, onAnswer }: { q: NavQuestion; headingRef: HeadingRef; onAnswer: (next: string, label: string) => void }) {
  return (
    <GlossCard color="blue" data-nav-node={q.id} aria-labelledby="nav-q" className="p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-primary">Question</p>
      <h2 id="nav-q" ref={headingRef} tabIndex={-1} className="text-2xl font-extrabold text-navy focus:outline-none">{q.prompt}</h2>
      {q.help && <p className="mt-1 text-sm text-muted-foreground">{q.help}</p>}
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

function RecommendationCard({ r, headingRef, onNext }: { r: NavRecommendation; headingRef: HeadingRef; onNext: (to: string) => void }) {
  const refer = /\*\*refer\*\*/i.test(r.action);
  return (
    <GlossCard color={refer ? "red" : "emerald"} data-nav-node={r.id} aria-labelledby="nav-r" className="p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-success-strong">Recommendation</p>
      <h2 id="nav-r" ref={headingRef} tabIndex={-1} className="text-xl font-semibold leading-snug text-navy focus:outline-none"><Emphasis text={r.action} /></h2>
      {r.dose && <div className="mt-3"><BnfChip drug={r.dose.drug} mg={r.dose.mg} {...(r.dose.label ? { label: r.dose.label } : {})} /></div>}
      <div className="mt-3 flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-sm">
        <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-navy" aria-hidden />
        <p><span className="font-bold text-navy">Check: </span><Emphasis text={r.check} /></p>
      </div>
      <Disclosure id={`why-${r.id}`} label="Why & exceptions" openLabel="Hide why & exceptions">
        <ul className="list-disc space-y-1 pl-5 text-sm">{r.why.map((w) => <li key={w}><Emphasis text={w} /></li>)}</ul>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs">{r.sources.map((s) => <ExtLink key={s.id} href={s.url}>{s.label}</ExtLink>)}</p>
      </Disclosure>
      {r.next && <Button className="mt-2 min-h-11" onClick={() => onNext(r.next!.to)}>{r.next.label} <ArrowRight /></Button>}
    </GlossCard>
  );
}
