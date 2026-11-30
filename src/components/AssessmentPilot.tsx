import { CheckCircle2, ClipboardCheck, Compass, XCircle } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import type { CaseProgress } from "@/lib/store";
import { NO_FINDING, assessmentPassed, coachSummary, reviewCase, type AssessmentPilot, type CaseMode, type DecisionReview } from "@/lib/assessment-pilot";
import { cn } from "@/lib/utils";
import { GlossCard } from "./GlossCard";
import { DraftBadge } from "./Topics";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

const modes: { id: CaseMode; title: string; text: string; Icon: typeof Compass }[] = [
  { id: "guided", title: "Coached", text: "Pick what to ask, stage by stage, and get an immediate response. Each stage opens when you find the key question. Best for a first attempt.", Icon: Compass },
  { id: "assessment", title: "Assessment", text: "No prompts and no feedback until the end. Your first answer is scored, on the decision and on your use of the evidence.", Icon: ClipboardCheck },
];

/**
 * Mode cards until a mode is chosen, then one compact line. The mode can be changed only until the learner
 * opens or picks anything (locked), so an Assessment score is never assisted by Coached feedback.
 */
export function ModeChooser({ mode, chosen, locked, onChange, onReopen, onRestart }: { mode: CaseMode; chosen: boolean; locked: boolean; onChange: (m: CaseMode) => void; onReopen: () => void; onRestart: () => void }) {
  if (chosen || locked) return (
    <p className="flex flex-wrap items-center gap-2 text-xs" data-case-mode={mode} data-mode-locked={locked ? "yes" : "no"}>
      <span className="rounded-full bg-navy px-2.5 py-0.5 font-semibold text-primary-foreground">{mode === "assessment" ? "Assessment mode" : "Coached mode"}</span>
      <span className="text-muted-foreground">{mode === "assessment" ? "No prompts. Your first answer is scored; feedback comes in the debrief." : "Feedback at every step."}</span>
      {locked ? <span className="text-muted-foreground">To change mode, <button type="button" className="font-semibold text-primary underline" onClick={() => { if (window.confirm("Start this case again? Your answers so far in this attempt will be cleared.")) onRestart(); }}>start again</button>.</span> : <button type="button" className="font-semibold text-primary underline" onClick={onReopen}>Change</button>}
      <DraftBadge />
    </p>
  );
  return (
    <fieldset className="rounded-xl border bg-card p-3" data-mode-chooser>
      <legend className="flex flex-wrap items-center gap-2 px-1 text-sm font-bold">How do you want to do this case?<DraftBadge /></legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {modes.map(({ id, title, text, Icon }) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => onChange(id)} className={cn("rounded-lg border p-3 text-left", mode === id ? "border-primary bg-primary-soft ring-2 ring-primary/30" : "bg-card")}>
            <span className="flex items-center gap-2 font-bold text-navy"><Icon className="size-4" aria-hidden />{title}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{text}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Assessment justification under the chosen answer. The finding the learner cites is scored (any essential
 * finding they opened is defensible); the written reason is saved for supervision and is not scored.
 */
export function JustificationPrompt({ prompt, opened, cited, onCite, value, onChange }: { prompt: string; opened: { id: string; label: string }[]; cited: string | null; onCite: (id: string) => void; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="mt-4 rounded-xl border bg-card p-3 text-sm" data-justification>
      <legend className="px-1 font-bold">{prompt}</legend>
      <div className="space-y-1" role="radiogroup" aria-label="Finding that most influenced your decision">
        {opened.map((f) => <button key={f.id} type="button" role="radio" aria-checked={cited === f.id} onClick={() => onCite(f.id)} className={cn("block w-full rounded-lg border p-2 text-left", cited === f.id ? "border-primary bg-primary-soft font-semibold" : "border-border/70")}>{f.label}</button>)}
        <button type="button" role="radio" aria-checked={cited === NO_FINDING} onClick={() => onCite(NO_FINDING)} className={cn("block w-full rounded-lg border p-2 text-left", cited === NO_FINDING ? "border-primary bg-primary-soft font-semibold" : "border-border/70")}>{opened.length ? "None of the findings I opened" : "I have not opened any findings"}</button>
      </div>
      <label className="mt-3 block font-semibold">Why? One sentence is enough.<Textarea aria-label="Why this finding" className="mt-1 font-normal" rows={2} value={value} onChange={(e) => onChange(e.target.value)} /></label>
      <span className="mt-1 block text-xs text-muted-foreground">The finding you choose is scored. Your reason is saved for supervision and is not scored.</span>
    </fieldset>
  );
}

/** The result for one decision: the decision and the use of evidence are scored and shown separately. */
export function AssessmentVerdict({ c, review }: { c: PathwayCase; review: DecisionReview }) {
  const label = (id: string) => c.actions.find((a) => a.id === id)?.label ?? id;
  const ok = review.outcome === "correct-complete";
  const evidenceOk = review.evidence === "used" || review.evidence === "reviewed";
  return (
    <div className={cn("rounded-xl border-l-4 p-4", ok ? "border-success bg-success-soft" : review.outcome === "correct-incomplete" ? "border-warning bg-warning-soft" : "border-destructive bg-destructive-soft")} data-assessment-verdict={review.outcome} data-evidence={review.evidence}>
      <p className="font-extrabold text-navy">{review.label}</p>
      <ul className="mt-2 space-y-1 text-sm font-semibold">
        <li className="flex gap-2" data-score="decision">{review.decisionCorrect ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />}{review.decisionLabel}</li>
        <li className="flex gap-2" data-score="evidence">{evidenceOk ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />}{review.evidenceLabel}</li>
      </ul>
      {review.mode === "assessment" && <p className="mt-2 text-sm" data-cited><span className="font-semibold">Finding you cited:</span> {!review.cited || review.cited === NO_FINDING ? "none" : label(review.cited)}{review.evidence === "not-relevant" && ". It is not one of the findings this decision rests on; see the list below."}</p>}
      {review.missed.length > 0 && <><p className="mt-3 text-sm">{review.decisionCorrect ? "Your answer was right, but you" : "You"} committed without opening {review.missed.length === 1 ? "a finding" : "findings"} this decision rests on.</p><ul className="mt-2 space-y-2 text-sm">{review.missed.map((m) => <li key={m.id}><span className="font-semibold">Not opened: {label(m.id)}.</span> {m.why}</li>)}</ul></>}
      {review.reviewed.length > 0 && <><p className="mt-3 text-sm font-semibold" data-support>How the findings you opened {review.decisionCorrect ? "support the decision" : "bear on the decision"}</p><ul className="mt-1 space-y-2 text-sm">{review.reviewed.map((m) => <li key={m.id}><span className="font-semibold">{label(m.id)}{review.cited === m.id ? " (the one you cited)" : ""}.</span> {m.why}</li>)}</ul></>}
      {review.mode === "assessment" && review.attempts > 1 && <p className="mt-2 text-xs text-muted-foreground" data-attempts>Scored on your first answer. You have answered this {review.attempts} times.</p>}
      {review.mode === "guided" && <p className="mt-2 text-xs text-muted-foreground">Completed in Coached mode, with feedback at each step.</p>}
    </div>
  );
}

/** Three-part debrief: what you checked, what you decided, how you would explain it. */
export function AssessmentDebrief({ c, pilot, progress, onExplain, onReview }: { c: PathwayCase; pilot: AssessmentPilot; progress: CaseProgress; onExplain: (v: string) => void; onReview: (decisionId: string) => void }) {
  const reviews = reviewCase(pilot, progress);
  const passed = assessmentPassed(reviews, pilot);
  const label = (id: string) => c.actions.find((a) => a.id === id)?.label ?? id;
  const mode = reviews.some((r) => r.mode === "guided") ? "guided" : "assessment";
  const explanation = progress.explanation ?? "";
  const coach = coachSummary(c.id, progress.coachPicks ?? []);
  return (
    <section className="space-y-5" aria-label="Assessment debrief" data-assessment-debrief={passed ? "complete" : "incomplete"}>
      <div>
        <div className="flex flex-wrap items-center gap-2"><span className={cn("rounded-full px-3 py-1 text-sm font-bold", passed ? "bg-success-soft text-success-strong" : "bg-warning-soft text-navy")}>{passed ? "Assessment complete" : reviews.every((r) => r.outcome !== "not-correct") ? "Decisions correct · assessment incomplete" : "Assessment incomplete"}</span><span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{mode === "assessment" ? "Assessment mode · scored on first answers" : "Coached mode (with feedback at each step)"}</span><DraftBadge /></div>
        <h2 className="mt-3 text-2xl font-extrabold">Debrief</h2>
        {mode === "guided" && coach.picks > 0 && <p className="mt-1 text-sm" data-coach-summary>You found {coach.keysFound} of {coach.keys} key questions in {coach.picks} picks{coach.unhelpful ? `, ${coach.unhelpful} of them unhelpful` : ", none of them unhelpful"}.</p>}
      </div>

      <GlossCard>
        <h3 className="text-lg font-bold">1. What you checked</h3>
        <p className="mt-1 text-sm text-muted-foreground">The essential findings for each decision, and whether you opened them before committing.</p>
        {pilot.decisions.map((d) => { const r = reviews.find((x) => x.decisionId === d.id); return (
          <div key={d.id} className="mt-4">
            <p className="font-semibold text-navy">{d.prompt}</p>
            <ul className="mt-2 space-y-2 text-sm">{(pilot.essential[d.id] ?? []).map((e) => { const opened = r?.reviewed.some((x) => x.id === e.id); return (
              <li key={e.id} className="flex gap-2" data-essential={opened ? "opened" : "missed"}>
                {opened ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />}
                <span><span className="font-semibold">{opened ? "Opened" : "Not opened"}: {label(e.id)}.</span> {e.why}</span>
              </li>); })}</ul>
          </div>); })}
      </GlossCard>

      <GlossCard>
        <h3 className="text-lg font-bold">2. What you decided</h3>
        {pilot.decisions.map((d) => { const r = reviews.find((x) => x.decisionId === d.id); const o = d.options.find((x) => x.id === (r?.optionId ?? progress.decisions[d.id])); const record = progress.decisionRecords.find((x) => x.decisionId === d.id && x.optionId === r?.optionId); return (
          <div key={d.id} className="mt-4 border-t pt-3 first:border-t-0" data-decided={d.id}>
            <p className="font-semibold text-navy">{d.prompt}</p>
            <p className="mt-1 text-sm"><span className="font-semibold">You chose:</span> {o?.text}</p>
            {r && <div className="mt-2"><AssessmentVerdict c={c} review={r} /></div>}
            {record?.reflection && <p className="mt-2 rounded-lg bg-muted p-2 text-sm"><span className="font-semibold">Your reason (not scored):</span> {record.reflection}</p>}
            <Button className="mt-2" size="sm" variant="outline" onClick={() => onReview(d.id)}>Review teaching or try again</Button>
          </div>); })}
      </GlossCard>

      <GlossCard>
        <h3 className="text-lg font-bold">3. How you would explain it</h3>
        <p className="mt-2 rounded-2xl rounded-tl-sm border bg-primary-soft p-3 font-semibold text-navy">{pilot.explainPrompt}</p>
        <label className="mt-3 block text-sm font-semibold">Your explanation, in plain words<Textarea aria-label="Your explanation to the patient" className="mt-1 font-normal" rows={4} value={explanation} onChange={(e) => onExplain(e.target.value)} /></label>
        <p className="mt-1 text-xs text-muted-foreground">Not scored. Saved for supervision.</p>
        <details className="mt-3" data-model-explanation><summary className="cursor-pointer font-semibold text-primary">Compare with a model explanation</summary><p className="mt-2 text-sm leading-relaxed">“{pilot.modelExplanation}”</p></details>
      </GlossCard>
    </section>
  );
}
