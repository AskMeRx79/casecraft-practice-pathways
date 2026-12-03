import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import type { CoachItem, ReviewVisitData } from "@/lib/assessment-pilot";
import { CoachedConsultation } from "./CoachedConsultation";
import { PatientRecordView } from "./CoachedFlow";
import { Fib4Calculator } from "./Fib4Calculator";
import { ListenButton } from "./ListenButton";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

/**
 * The patient comes back for results: the second half of a case that could not be decided at the first visit.
 * The learner reads the new results, talks to the patient, makes the assessment, and decides whether a
 * prescription is needed. Draft pilot (case 1).
 */
export function ReviewVisit({ c, visit, picks, onPick, choice, onSubmit, onContinue, onBack, nextLabel, backLabel = "Back to the debrief" }: { c: PathwayCase; visit: ReviewVisitData; picks: string[]; onPick: (item: CoachItem) => void; /** The option the learner submitted, once they have. */ choice?: string; rxDecision?: "prescribe" | "none"; onSubmit: (optionId: string, rx?: "prescribe" | "none") => void; onContinue: () => void; onBack: () => void; /** What the button after the verdict says. */ nextLabel: string; backLabel?: string }) {
  const [pick, setPick] = useState(""); const [rx, setRx] = useState<"" | "prescribe" | "none">("");
  const askRx = visit.askRx !== false;
  const key = visit.stage.bank.find((i) => i.kind === "key")!;
  const ready = picks.includes(key.id);
  const chosen = visit.decision.options.find((o) => o.id === choice);
  const tone = chosen?.quality === "best" ? "border-success bg-success-soft" : chosen?.quality === "unsafe" ? "border-destructive bg-destructive-soft" : "border-warning bg-warning-soft";
  return (
    <section className="space-y-5" aria-label={visit.askRx === false ? "Later review" : "Results visit"} data-review-visit data-review-state={chosen ? "submitted" : ready ? "deciding" : "gathering"}>
      <Button variant="ghost" className="-ml-3" onClick={onBack}><ArrowLeft aria-hidden />{backLabel}</Button>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-primary-soft px-4 py-3" data-review-appointment><span className="rounded-full bg-card px-3 py-1 text-sm font-bold text-navy">{visit.when}</span><p className="font-bold text-navy">{c.patient.name}, {c.patient.age} · {visit.reason}</p></div>
      <PatientRecordView c={c} record={visit.record} />
      <div className="rounded-2xl rounded-tl-sm border bg-card p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{c.patient.name} sits down and says</p><p className="mt-1 text-xl font-bold leading-snug text-navy">“{visit.opening}”</p><ListenButton clipId={`${visit.askRx === false ? "later" : "review"}:${c.id}`} text={visit.opening} label="Hear it" /></div>
      <CoachedConsultation single c={c} stages={[visit.stage]} picks={picks} onPick={onPick} />
      {!ready && !chosen && <p className="text-sm text-muted-foreground">Find the key check to move on to your decision.</p>}
      {ready && !chosen && <div className="space-y-5 rounded-xl border bg-card p-4" data-review-decision>
        <fieldset><legend className="text-lg font-bold">{visit.decision.prompt}</legend><div className="mt-2 grid gap-2" role="radiogroup" aria-label={visit.decision.prompt}>{visit.decision.options.map((o) => <button key={o.id} type="button" role="radio" aria-checked={pick === o.id} onClick={() => setPick(o.id)} className={cn("min-h-11 rounded-lg border p-3 text-left", pick === o.id ? "border-primary bg-primary-soft font-semibold text-navy" : "border-border/70 bg-card")}>{o.text}</button>)}</div></fieldset>
        {visit.tool === "fib4" && <details className="rounded-xl border bg-card p-3" data-tool-before><summary className="cursor-pointer font-semibold text-primary">Open the FIB-4 calculator</summary><div className="mt-3"><Fib4Calculator /></div></details>}
        {askRx && <fieldset data-rx-decision><legend className="text-lg font-bold">Does this patient need a prescription today?</legend><div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Does this patient need a prescription today?">{([["prescribe", "Yes: start or change a medicine"], ["none", "No prescription today"]] as const).map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={rx === v} onClick={() => setRx(v)} className={cn("min-h-11 rounded-lg border p-3 text-left", rx === v ? "border-primary bg-primary-soft font-semibold text-navy" : "border-border/70 bg-card")}>{text}</button>)}</div></fieldset>}
        <Button size="lg" disabled={!pick || (askRx && !rx)} onClick={() => onSubmit(pick, askRx && rx ? rx : undefined)}>Submit decision</Button>
      </div>}
      {chosen && <>
        <div className={cn("rounded-xl border p-4", tone)} data-card="review-decision" data-quality={chosen.quality}>
          <p className={cn("flex items-center gap-2 text-xl font-extrabold", chosen.quality === "best" ? "text-success-strong" : chosen.quality === "unsafe" ? "text-destructive" : "text-navy")}>{chosen.quality === "best" ? <CheckCircle2 className="size-6" aria-hidden /> : <ShieldAlert className="size-6" aria-hidden />}{chosen.quality === "best" ? "Assessment correct" : chosen.quality === "unsafe" ? "Assessment unsafe" : "Assessment not quite right"}</p>
          <p className="mt-1">{chosen.quality === "best" ? chosen.feedback : `You chose “${chosen.text}”. ${chosen.feedback}`}</p>
          <p className="mt-1 text-sm text-muted-foreground">Source: {chosen.source}</p>
        </div>
        <div className="rounded-xl bg-primary-soft p-4" data-card="review-explain"><p className="text-xl font-extrabold text-primary">How you might explain it</p><p className="mt-1">{visit.explain}</p></div>
        {visit.resources && visit.resources.length > 0 && <div className="rounded-xl border bg-card p-4" data-card="resources"><p className="text-xl font-extrabold text-navy">Resources for this situation</p><p className="text-sm text-muted-foreground">What to reach for, and when.</p><ul className="mt-2 divide-y">{visit.resources.map((r) => <li key={r.title} className="py-2.5" data-resource><p className="font-semibold text-navy">{r.url ? <a className="text-primary underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> : r.title} <span className="font-normal text-muted-foreground">· {r.source}</span></p><p className="text-sm"><span className="font-semibold">Use it when: </span>{r.when}</p></li>)}</ul>{visit.tool === "fib4" && <div className="mt-3"><Fib4Calculator /></div>}</div>}
        <Button size="lg" onClick={onContinue} data-review-next>{nextLabel}<ArrowRight aria-hidden /></Button>
      </>}
    </section>
  );
}
