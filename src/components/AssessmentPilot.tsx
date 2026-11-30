import { CheckCircle2, ClipboardCheck, Compass, XCircle } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import type { CaseProgress } from "@/lib/store";
import { assessmentPassed, reviewCase, type AssessmentPilot, type CaseMode, type DecisionReview } from "@/lib/assessment-pilot";
import { cn } from "@/lib/utils";
import { GlossCard } from "./GlossCard";
import { DraftBadge } from "./Topics";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

const modes: { id: CaseMode; title: string; text: string; Icon: typeof Compass }[] = [
  { id: "guided", title: "Guided", text: "Prompts tell you which information to open before each decision. Best for a first attempt.", Icon: Compass },
  { id: "assessment", title: "Assessment", text: "No prompts. You decide what to ask. You are judged on your decision and on reviewing the essential findings.", Icon: ClipboardCheck },
];

/** Shown before the first decision of an attempt. The mode is recorded with every decision. */
export function ModeChooser({ mode, onChange, locked }: { mode: CaseMode; onChange: (m: CaseMode) => void; locked: boolean }) {
  if (locked) return <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-xs" data-case-mode={mode}><span className="rounded-full bg-navy px-2.5 py-0.5 font-semibold text-primary-foreground">{mode === "assessment" ? "Assessment mode" : "Guided mode"}</span><DraftBadge /></p>;
  return (
    <fieldset className="mt-3 rounded-xl border bg-card p-3" data-mode-chooser>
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

/** Unscored reflection under the chosen answer; saved with the attempt for supervision. */
export function ReflectionPrompt({ prompt, value, onChange }: { prompt: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="mt-4 block rounded-xl border bg-card p-3 text-sm font-semibold" data-reflection>
      {prompt}
      <Textarea aria-label="Reflection" className="mt-2 font-normal" rows={2} value={value} onChange={(e) => onChange(e.target.value)} />
      <span className="mt-1 block text-xs font-normal text-muted-foreground">Not scored. Saved with this attempt for supervision.</span>
    </label>
  );
}

/** The assessment verdict for one decision, shown with the feedback: names any essential finding that was skipped. */
export function AssessmentVerdict({ c, review }: { c: PathwayCase; review: DecisionReview }) {
  const label = (id: string) => c.actions.find((a) => a.id === id)?.label ?? id;
  const ok = review.outcome === "correct-complete";
  return (
    <div className={cn("rounded-xl border-l-4 p-4", ok ? "border-success bg-success-soft" : review.outcome === "correct-incomplete" ? "border-warning bg-warning-soft" : "border-destructive bg-destructive-soft")} data-assessment-verdict={review.outcome}>
      <p className="font-extrabold text-navy">{review.label}</p>
      {review.outcome === "correct-incomplete" && <p className="mt-1 text-sm">Your answer was right, but you committed without opening {review.missed.length === 1 ? "an essential finding" : "essential findings"}. A safe decision rests on this information, so the assessment is not complete yet.</p>}
      {review.missed.length > 0 && <ul className="mt-2 space-y-2 text-sm">{review.missed.map((m) => <li key={m.id}><span className="font-semibold">Not opened: {label(m.id)}.</span> {m.why}</li>)}</ul>}
      {review.mode === "guided" && <p className="mt-2 text-xs text-muted-foreground">Completed in Guided mode, with prompts.</p>}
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
  return (
    <section className="space-y-5" aria-label="Assessment debrief" data-assessment-debrief={passed ? "complete" : "incomplete"}>
      <div>
        <div className="flex flex-wrap items-center gap-2"><span className={cn("rounded-full px-3 py-1 text-sm font-bold", passed ? "bg-success-soft text-success-strong" : "bg-warning-soft text-navy")}>{passed ? "Assessment complete" : reviews.every((r) => r.outcome !== "not-correct") ? "Decisions correct · assessment incomplete" : "Assessment incomplete"}</span><span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{mode === "assessment" ? "Assessment mode" : "Guided mode (with prompts)"}</span><DraftBadge /></div>
        <h2 className="mt-3 text-2xl font-extrabold">Debrief</h2>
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
        {pilot.decisions.map((d) => { const r = reviews.find((x) => x.decisionId === d.id); const o = d.options.find((x) => x.id === progress.decisions[d.id]); const record = [...progress.decisionRecords].reverse().find((x) => x.decisionId === d.id); return (
          <div key={d.id} className="mt-4 border-t pt-3 first:border-t-0">
            <p className="font-semibold text-navy">{d.prompt}</p>
            <p className="mt-1 text-sm"><span className="font-semibold">You chose:</span> {o?.text}</p>
            <p className={cn("mt-1 text-sm font-bold", r?.outcome === "correct-complete" ? "text-success-strong" : r?.outcome === "correct-incomplete" ? "text-navy" : "text-destructive")}>{r?.label}</p>
            {record?.reflection && <p className="mt-2 rounded-lg bg-muted p-2 text-sm"><span className="font-semibold">Your reflection (not scored):</span> {record.reflection}</p>}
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

/**
 * Guided mode: a visible checklist of what to open before this decision. Each row opens the finding
 * for the learner and ticks off. This is the prompt that Assessment mode removes.
 */
export function GuidePanel({ c, requires, revealed, onOpen }: { c: PathwayCase; requires: string[]; revealed: string[]; onOpen: (id: string) => void }) {
  const left = requires.filter((id) => !revealed.includes(id)).length;
  return (
    <div className="mt-3 rounded-xl border-l-4 border-primary bg-primary-soft p-4" data-guide-panel>
      <p className="flex items-center gap-2 font-bold text-navy"><Compass className="size-4" aria-hidden />Guided: open these before you decide</p>
      <ul className="mt-2 space-y-2">
        {requires.map((id) => { const a = c.actions.find((x) => x.id === id); const done = revealed.includes(id); return (
          <li key={id} className="flex flex-wrap items-center gap-2 text-sm" data-guide-item={done ? "opened" : "todo"}>
            {done ? <CheckCircle2 className="size-4 shrink-0 text-success-strong" aria-hidden /> : <span className="size-4 shrink-0 rounded-full border-2 border-primary" aria-hidden />}
            <span className={cn("font-semibold", done && "text-muted-foreground line-through")}>{a?.label ?? id}</span>
            {!done && <Button size="sm" variant="outline" className="ml-auto bg-card" onClick={() => onOpen(id)}>Open</Button>}
          </li>); })}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">{left ? `${left} still to open. The answer unlocks when all are open.` : "All opened. Now answer the question."}</p>
    </div>
  );
}

/** Assessment mode: says plainly that there are no prompts and what is judged. */
export function AssessmentBanner() {
  return (
    <div className="mt-3 rounded-xl border-l-4 border-navy bg-muted p-4" data-assessment-banner>
      <p className="flex items-center gap-2 font-bold text-navy"><ClipboardCheck className="size-4" aria-hidden />Assessment: no prompts</p>
      <p className="mt-1 text-sm">Decide for yourself what to ask, examine and check. You can answer at any time. You are judged on your decision and on whether you opened the findings a safe decision depends on.</p>
    </div>
  );
}
