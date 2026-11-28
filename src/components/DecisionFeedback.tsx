import { clinicalSources, isContrastCase } from "@/lib/treatment-context";
import { useEffect, useRef } from "react";
import type { Decision, DecisionOption } from "@/lib/data";
import { decisionTeaching, ng136Evidence } from "@/lib/decision-teaching";
import { Button } from "./ui/button";
import { Chip } from "./kit";

export function DecisionFeedback({ caseId, decision, choice, onRetry, onContinue }: { caseId: string; decision: Decision; choice: DecisionOption; onRetry: () => void; onContinue: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const teaching = decisionTeaching(caseId, decision, choice);
  useEffect(() => { ref.current?.focus(); ref.current?.scrollIntoView?.({ block: "start", behavior: "instant" }); }, [decision.id, choice.id]);
  return <section ref={ref} tabIndex={-1} aria-label="Your decision / Feedback" aria-live="polite" className="space-y-6 text-base leading-relaxed">
    <h3 className="text-xl font-extrabold">Your decision / Feedback</h3>
    <div><h4 className="font-bold">Your choice</h4><p>{choice.text}</p><Chip tone={teaching.status === "Unsafe" ? "alert" : teaching.status === "Appropriate" ? "ok" : "warn"}>{teaching.status}</Chip></div>
    <div><h4 className="font-bold">Why this matters</h4><p>{teaching.why}</p></div>
    <div><h4 className="font-bold text-primary">Preferred approach</h4><p>{teaching.preferred}</p><details className="mt-2"><summary className="cursor-pointer font-semibold">Acceptable alternative and trade-off</summary><p>{teaching.alternative}</p></details></div>
    <div><h4 className="font-bold">Next clinical actions</h4><ol className="ml-5 list-decimal space-y-2">{teaching.steps.map(step => <li key={step}>{step}</li>)}</ol></div>
    <details className="border-y py-4"><summary className="cursor-pointer font-semibold text-primary">Compare the other options</summary><div className="mt-3"><h4 className="font-bold">Why the other options are less suitable</h4><ul className="mt-2 space-y-3">{teaching.alternatives.map(o => <li key={o.choice}><strong>{o.choice}</strong><p>{o.reason}</p></li>)}</ul></div></details>
    <div><h4 className="font-bold">Evidence</h4>{choice.source&&<p className="text-sm" data-feedback-source><strong>Source:</strong> {choice.source}</p>}{decision.sources?decision.sources.map(s=><a key={s.url+s.label} className="block font-semibold text-primary underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>):<a className="font-semibold text-primary underline" href={ng136Evidence?.url} target="_blank" rel="noopener noreferrer">NICE · {ng136Evidence?.title}</a>}<div className="space-y-1">{isContrastCase(caseId)&&[clinicalSources.sps,...(caseId==="context-albuminuria"?[clinicalSources.ckd]:[]),clinicalSources.risk].map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="block font-semibold text-primary underline">{s.title}</a>)}</div><p className="text-xs text-muted-foreground">Educational case; current source and clinical review required before real use.</p></div>
    <p className="text-xs text-muted-foreground">Latest committed answer determines consultation completion; a retry keeps findings, notes and earlier attempts. Acceptable alternatives require refinement for safe completion. Prescribing uses a separate best-safe-attempt record.</p>
    <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={onRetry}>Try again</Button><Button onClick={onContinue}>Continue</Button></div>
  </section>;
}