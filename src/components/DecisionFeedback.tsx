import { clinicalSources, isContrastCase } from "@/lib/treatment-context";
import { useEffect, useRef, type ReactNode } from "react";
import type { Decision, DecisionOption } from "@/lib/data";
import { decisionTeaching, ng136Evidence } from "@/lib/decision-teaching";
import { Button } from "./ui/button";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function DecisionFeedback({ caseId, decision, choice, onRetry, onContinue, verdict }: { caseId: string; decision: Decision; choice: DecisionOption; onRetry: () => void; onContinue: () => void; /** Assessment-mode result for this decision, shown under the verdict. */ verdict?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const teaching = decisionTeaching(caseId, decision, choice);
  useEffect(() => { ref.current?.focus(); ref.current?.scrollIntoView?.({ block: "start", behavior: "instant" }); }, [decision.id, choice.id]);
  const best = choice.quality === "best";
  const tone = teaching.status === "Unsafe" ? { box: "border-destructive bg-destructive-soft", text: "text-destructive", Icon: XCircle, title: "Unsafe choice" } : best ? { box: "border-success bg-success-soft", text: "text-success-strong", Icon: CheckCircle2, title: "Good choice" } : { box: "border-warning bg-warning-soft", text: "text-navy", Icon: AlertTriangle, title: "Nearly: this could be safer" };
  // Short by default: verdict, the reason, and (if not the best answer) the better answer. Everything else is one tap away.
  return <section ref={ref} tabIndex={-1} aria-label="Your decision / Feedback" aria-live="polite" className="space-y-4 text-base leading-relaxed" data-feedback={teaching.status}>
    <div className={cn("rounded-xl border-l-4 p-4", tone.box)}>
      <h3 className={cn("flex items-center gap-2 text-xl font-extrabold", tone.text)}><tone.Icon className="size-6 shrink-0" aria-hidden />{tone.title}</h3>
      <p className="mt-2 text-sm"><span className="font-semibold">You chose:</span> {choice.text}</p>
    </div>
    {verdict}
    <div><h4 className="font-bold">Why</h4><p>{teaching.why}</p>{choice.source&&<p className="mt-1 text-xs text-muted-foreground" data-feedback-source><strong>Source:</strong> {choice.source}</p>}</div>
    {!best&&<div className="rounded-xl border bg-card p-4"><h4 className="font-bold text-primary">A better answer</h4><p>{teaching.preferred}</p></div>}
    <div className="flex flex-wrap gap-3">{best?<><Button onClick={onContinue}>Continue</Button><Button variant="outline" onClick={onRetry}>Try again</Button></>:<><Button onClick={onRetry}>Try again</Button><Button variant="outline" onClick={onContinue}>Continue</Button></>}</div>
    <details className="rounded-xl border bg-card p-4" data-feedback-more>
      <summary className="cursor-pointer font-semibold text-primary">More detail: next steps, other options and evidence</summary>
      <div className="mt-4 space-y-5">
        <div><h4 className="font-bold">Next clinical actions</h4><ol className="ml-5 list-decimal space-y-1">{teaching.steps.map(step => <li key={step}>{step}</li>)}</ol></div>
        <div><h4 className="font-bold">Why the other options are less suitable</h4><ul className="mt-1 space-y-2">{teaching.alternatives.map(o => <li key={o.choice}><strong>{o.choice}</strong><p>{o.reason}</p></li>)}</ul></div>
        <div><h4 className="font-bold">Acceptable alternative and trade-off</h4><p>{teaching.alternative}</p></div>
        <div><h4 className="font-bold">Evidence</h4>{decision.sources?decision.sources.map(s=><a key={s.url+s.label} className="block font-semibold text-primary underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>):<a className="font-semibold text-primary underline" href={ng136Evidence?.url} target="_blank" rel="noopener noreferrer">NICE · {ng136Evidence?.title}</a>}<div className="space-y-1">{isContrastCase(caseId)&&[clinicalSources.sps,...(caseId==="context-albuminuria"?[clinicalSources.ckd]:[]),clinicalSources.risk].map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="block font-semibold text-primary underline">{s.title}</a>)}</div><p className="text-xs text-muted-foreground">Educational case; current source and clinical review required before real use.</p></div>
        <p className="text-xs text-muted-foreground">Your latest answer counts. Trying again keeps your findings and notes. An answer marked "nearly" needs improving before the case counts as safely completed.</p>
      </div>
    </details>
  </section>;
}