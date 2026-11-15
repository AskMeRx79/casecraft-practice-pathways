import { useEffect, useRef } from "react";
import { firstPrescriptionPlan, ng136Evidence } from "@/lib/decision-teaching";
import { prescribingCorrections } from "@/lib/prescribing-teaching";
import type { PrescribingAttempt } from "@/lib/prescribing";
import { academyResources } from "@/lib/academy-resources";
import { GlossCard } from "./GlossCard";
import { Chip } from "./kit";
import { Button } from "./ui/button";

export function PrescribingDebrief({ attempt, number, onRetry }: { attempt: PrescribingAttempt; number: number; onRetry: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const corrections = prescribingCorrections(attempt);
  useEffect(() => { ref.current?.focus(); ref.current?.scrollIntoView?.({ block: "start", behavior: "instant" }); }, [attempt]);
  const critical = corrections.filter(c => c.critical);
  return <GlossCard ref={ref} tabIndex={-1} aria-label="Prescribing Debrief" aria-live="polite" color={attempt.result.passed ? "emerald" : attempt.result.critical.length ? "red" : "gold"} className="space-y-4 text-sm leading-relaxed">
    <h3 className="text-xl font-extrabold">Prescribing Debrief</h3><Chip tone={attempt.result.passed ? "ok" : attempt.result.critical.length ? "alert" : "warn"}>{attempt.result.passed ? "Safe training completion" : "Not passed — revise draft"} · attempt {number} · {attempt.result.pct}%</Chip>
    <p>{attempt.result.educatorStatus}</p>
    <div><h4 className={attempt.result.critical.length ? "font-bold text-destructive" : "font-bold"}>Critical safety issues</h4>{attempt.result.critical.length ? <ul className="ml-5 list-disc space-y-2">{critical.map(c => <li key={c.domain}><strong>{c.domain}:</strong> {c.fields.join("; ")}. {c.why}</li>)}{attempt.result.critical.filter(t => !corrections.some(c => c.critical && c.ruleMessage === t)).map(t => <li key={t}>{t}</li>)}</ul> : <p>No critical failure recorded. This remains a training result, not clinical sign-off.</p>}</div>
    <div><h4 className="font-bold text-primary">What to change in your draft</h4>{corrections.length ? <div className="mt-2 space-y-4">{corrections.map(c => <div key={c.domain} className="border-l-2 border-primary pl-3"><h5 className="font-bold">{c.domain} · {c.fields.join("; ")}</h5><p>{c.change}</p><details className="mt-1"><summary className="cursor-pointer font-semibold">Your submitted fields</summary><p className="break-words">{c.entered}</p></details><p className="mt-1"><strong>Why:</strong> {c.why}</p></div>)}</div> : <p>No rubric corrections required. Verify current sources, person-specific suitability and educator approval before any real use.</p>}</div>
    {attempt.caseId === "first-prescription" && <div><h4 className="font-bold text-primary">Corrected exemplar PLAN — not a prescription</h4><p>Confirmed stage 2 → assess eligibility and shared decision → suitable step-1 class → counsel, monitor, follow up and document.</p><details className="mt-2"><summary className="cursor-pointer font-semibold">Read the person-specific exemplar plan</summary><ol className="ml-5 list-decimal space-y-2">{firstPrescriptionPlan.map(t => <li key={t}>{t}</li>)}</ol></details><p className="mt-2 font-semibold">No auto-approved numeric dose; this plan does not fill or approve your draft.</p></div>}
    <div><h4 className="font-bold">Next attempt checklist</h4><ol className="ml-5 list-decimal space-y-1"><li>Review the listed missing or unsuitable fields against the requested findings.</li><li>Revise the saved draft; preserve valid checks and reasoning rather than restarting the case.</li><li>Confirm person-specific eligibility, shared discussion and conditional source verification.</li><li>Check monitoring, named follow-up, documentation and safety-netting, then resubmit.</li></ol></div>
    <div><h4 className="font-bold">Evidence</h4><a className="text-primary underline" href={ng136Evidence?.url} target="_blank" rel="noopener noreferrer">NICE · {ng136Evidence?.title}</a>{attempt.result.sources.filter(id => id !== "ng136").map(id => { const r = academyResources.find(r => r.id === id); return r ? <a className="mt-1 block text-primary underline" key={id} href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> : null; })}</div>
    <p className="text-xs text-muted-foreground">This panel shows the latest submitted draft. Best safe prescribing attempt is retained for progression; a later failed attempt is still shown as not passed. Every critical gate must pass on a new attempt.</p>
    <Button variant="outline" onClick={onRetry}>Try again — revise draft</Button>
  </GlossCard>;
}