import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import type { CaseProgress } from "@/lib/store";
import type { PrescribingAttempt } from "@/lib/prescribing";
import { type AssessmentPilot, consultationSummary, reviewCase, rubricScores, takeAways } from "@/lib/assessment-pilot";
import type { TopicId } from "@/lib/topics";
import { prescribingSummary } from "./PrescribingDebrief";
import { CaseLink } from "./Topics";
import { Chip } from "./kit";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

const tidy = (text: string) => { const parts = text.split(": "); return parts.length > 2 ? parts.slice(1).join(": ") : text; };

/**
 * The last page of a clinic visit: one summary of the consultation and the prescription, what to take to the
 * next clinic, and one clear next step. Draft pilot (paged visits only).
 */
export function CaseFinish({ c, pilot, progress, attempt, expectsPrescription, nextCase, topic, skills, rxDecision, noDrugIsRight, reviewRow, laterRow, onWritePrescription, onBack, onRestart }: { c: PathwayCase; pilot: AssessmentPilot; progress: CaseProgress; /** The latest prescribing attempt for this case, if any. */ attempt?: PrescribingAttempt; expectsPrescription: boolean; nextCase?: PathwayCase; topic: TopicId; skills: string[]; /** What the learner decided at the close; absent on older attempts, which always went to the pad. */ rxDecision?: "prescribe" | "none"; /** True where starting or changing nothing is a right outcome for this case. */ noDrugIsRight?: boolean; /** The outcome of the results visit, where the case has one. */ reviewRow?: { ok: boolean; pending?: boolean; title: string; detail?: string }; laterRow?: { ok: boolean; pending?: boolean; title: string; detail?: string }; onWritePrescription?: () => void; onBack: () => void; onRestart: () => void }) {
  const first = reviewCase(pilot, progress, c.id)[0];
  const record = first ? progress.decisionRecords.find((r) => r.decisionId === first.decisionId) : undefined;
  const summary = first?.dialogue ? consultationSummary(c.id, first.dialogue, record?.asked ?? []) : undefined;
  const rubric = record ? rubricScores(c.id, pilot, record) : undefined;
  const chosen = first ? pilot.decisions.find((d) => d.id === first.decisionId)?.options.find((o) => o.id === first.optionId) : undefined;
  const rx = attempt ? prescribingSummary(attempt) : undefined;
  const rows: { id: string; ok: boolean; pending?: boolean; title: string; detail?: string }[] = [];
  if (first?.dialogue) rows.push({ id: "assessment", ok: first.dialogue.classificationCorrect, title: first.dialogue.classificationCorrect ? "Assessment correct" : "Assessment not supported", detail: chosen?.text });
  if (summary) rows.push({ id: "consultation", ok: summary.complete, title: summary.complete ? "Consultation complete" : "Consultation incomplete", detail: summary.complete ? "You asked the important questions and followed up what the patient told you." : summary.gaps[0] });
  if (reviewRow) rows.push({ id: "review", ...reviewRow });
  const declined = rxDecision === "none";
  if (expectsPrescription && declined) rows.push(noDrugIsRight ? { id: "prescription", ok: true, title: "No prescription today: the right call", detail: "Nothing needed starting or changing at this visit." } : { id: "prescription", ok: false, title: "This patient needed a prescription today", detail: "A medicine needed starting or changing. Write it now to complete the case." });
  else if (expectsPrescription) rows.push(rx ? { id: "prescription", ok: rx.passed, title: rx.passed ? "Prescription passed the training checks" : "Prescription needs correcting", detail: rx.passed ? undefined : rx.items.slice(0, 3).map((t) => tidy(t.text)).join(" · ") } : { id: "prescription", ok: false, pending: true, title: "Prescription not submitted", detail: "Go back to write and sign it." });
  if (laterRow) rows.push({ id: "later", ...laterRow });
  const unfinished = rows.some((r) => r.pending);
  const take = takeAways[c.id];
  const toFind = (take?.practice ?? []).filter((q) => progress.practiceChecks?.[q.id] === "ask").map((q) => `Find out: ${q.ask}`);
  const next = [...(summary?.practise ?? []), ...(rx && !rx.passed ? rx.items.slice(0, 1).map((t) => t.detail && t.detail !== t.text ? t.detail : tidy(t.text)) : []), ...toFind].slice(0, 4);
  const carry = next.length ? next : (take?.points ?? []).slice(0, 2);
  return (
    <section className="space-y-5" aria-label={unfinished ? "Not finished yet" : "Case complete"} data-case-finish data-unfinished={unfinished ? "yes" : "no"}>
      <Button variant="ghost" className="-ml-3" onClick={onBack}><ArrowLeft aria-hidden />Back</Button>
      <h2 className="text-2xl font-extrabold">{unfinished ? "Not finished yet" : "Case complete"}</h2>
      <div className="grid items-start gap-5 min-[900px]:grid-cols-2">
      <div className="rounded-xl border bg-card p-4" data-finish-summary>
        <div className="flex items-baseline justify-between gap-2"><p className="text-xl font-extrabold text-navy">Your consultation</p>{rubric && <p className="text-xl font-extrabold text-navy" data-finish-score>{rubric.total} / {rubric.max}</p>}</div>
        <ul className="mt-2 divide-y">{rows.map((r) => <li key={r.id} className="flex items-start gap-3 py-2.5" data-finish-row={r.id} data-ok={r.ok ? "yes" : "no"}>
          <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-md", r.ok ? "bg-success text-white" : "bg-warning text-navy")}>{r.ok ? <CheckCircle2 className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}</span>
          <span className="min-w-0"><span className="block font-semibold text-navy">{r.title}</span>{r.detail && <span className="block text-muted-foreground">{r.detail}</span>}</span>
        </li>)}</ul>
      </div>
      {carry.length > 0 && <div className="rounded-xl bg-primary-soft p-4" data-finish-carry><p className="text-xl font-extrabold text-primary">Take to your next clinic</p><ul className="mt-1 list-disc space-y-1 pl-5">{carry.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {nextCase ? <Button asChild size="lg"><CaseLink topic={topic} caseId={nextCase.id}>Next case: {nextCase.title}<ArrowRight aria-hidden /></CaseLink></Button> : <Button asChild size="lg"><Link to="/passport">See your Skills Passport<ArrowRight aria-hidden /></Link></Button>}
        {declined && !noDrugIsRight && onWritePrescription && <Button size="lg" variant="outline" onClick={onWritePrescription} data-write-rx>Write the prescription</Button>}
        <Button size="lg" variant="outline" onClick={onRestart}><RotateCcw aria-hidden />Try this case again</Button>
        <Button asChild size="lg" variant="outline"><Link to="/cpd">Add to CPD record</Link></Button>
      </div>
      <details className="text-sm" data-finish-skills><summary className="cursor-pointer font-semibold text-primary">Skills this case counts towards</summary>
        <div className="mt-2 flex flex-wrap gap-2">{skills.map((x) => <Chip key={x} tone="primary">{x}</Chip>)}</div>
        <p className="mt-2 text-muted-foreground">Practice evidence, not formal supervisor sign-off.</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1"><Link className="font-semibold text-primary underline" to="/passport">Skills Passport</Link><Link className="font-semibold text-primary underline" to="/missions">Apply in practice</Link><Link className="font-semibold text-primary underline" to="/assessment">Pathway assessment</Link></p>
      </details>
    </section>
  );
}
