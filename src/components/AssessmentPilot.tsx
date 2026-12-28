import { useState } from "react";
import { CheckCircle2, ClipboardCheck, Compass, XCircle } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import type { CaseProgress } from "@/lib/store";
import { MessagesSquare } from "lucide-react";
import { TechniqueCards } from "./ClinicalTechniqueCard";
import { AlertTriangle, Mic } from "lucide-react";
import { NO_FINDING, assessmentPassed, bpTechnique, coachSummary, consultationSummary, learnMore, neutralAnswer, rubricNotAssessed, rubricScores, reasoningLabel, reviewCase, type AssessmentPilot, type Bearing, type CloseOption, closePlan, closeSafetyNet, takeAways, type CaseMode, type CoachItem, type DecisionReview } from "@/lib/assessment-pilot";
import { cn } from "@/lib/utils";
import { GlossCard } from "./GlossCard";
import { DraftBadge } from "./Topics";
import { ASSESSMENT_PILOT_RELEASE } from "@/lib/assessment-pilot";

/** The draft label shows only while this format is unreleased; learners on a released format never see it. */
const PilotDraftBadge = () => (ASSESSMENT_PILOT_RELEASE.status === "approved" ? null : <DraftBadge />);
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

export type ModeChoice = "guided" | "dialogue" | "assessment";
export const modeName: Record<ModeChoice, string> = { guided: "Coached mode", dialogue: "Dialogue assessment", assessment: "Assessment mode" };
const modes: { id: ModeChoice; title: string; text: string; Icon: typeof Compass }[] = [
  { id: "guided", title: "Coached", text: "See the patient, with feedback after every question.", Icon: Compass },
  { id: "dialogue", title: "Dialogue assessment", text: "The same visit with no feedback until the end.", Icon: MessagesSquare },
  { id: "assessment", title: "Assessment", text: "The earlier assessment screen, without the dialogue.", Icon: ClipboardCheck },
];

/**
 * Mode cards until a mode is chosen, then one compact line. The mode can be changed only until the learner
 * opens or picks anything (locked), so an Assessment score is never assisted by Coached feedback.
 */
export function ModeChooser({ mode, chosen, locked, onChange, onReopen, onRestart }: { mode: ModeChoice; chosen: boolean; locked: boolean; onChange: (m: ModeChoice) => void; onReopen: () => void; onRestart: () => void }) {
  if (chosen || locked) return (
    <p className="flex flex-wrap items-center gap-2 text-xs" data-case-mode={mode} data-mode-locked={locked ? "yes" : "no"}>
      <span className="rounded-full bg-navy px-2.5 py-0.5 font-semibold text-primary-foreground">{modeName[mode]}</span>
      <span className="text-muted-foreground">{mode === "guided" ? "Feedback at every step." : mode === "dialogue" ? "The coach is silent. Your submitted answer is scored; feedback comes in the debrief." : "No prompts. Your first answer is scored; feedback comes in the debrief."}</span>
      {locked ? <span className="text-muted-foreground">This mode has been retired. <button type="button" className="font-semibold text-primary underline" onClick={() => { if (window.confirm("Start this case again? Your answers so far in this attempt will be cleared.")) onRestart(); }}>Start again</button> to use the coached consultation.</span> : <button type="button" className="font-semibold text-primary underline" onClick={onReopen}>Change mode</button>}
      <PilotDraftBadge />
    </p>
  );
  return (
    <fieldset data-mode-chooser>
      <legend className="flex flex-wrap items-center gap-2 text-sm font-bold">How do you want to do this case?<PilotDraftBadge /></legend>
      <div className="mt-2 grid overflow-hidden rounded-xl border sm:grid-cols-3" role="radiogroup" aria-label="Mode">
        {modes.map(({ id, title, Icon }) => <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => onChange(id)} className={cn("flex min-h-11 items-center justify-center gap-2 px-3 py-2 text-sm font-bold", mode === id ? "bg-primary text-primary-foreground" : "bg-card text-navy")}><Icon className="size-4" aria-hidden />{title}</button>)}
      </div>
      <p className="mt-2 text-sm text-muted-foreground" data-mode-text>{modes.find((m) => m.id === mode)?.text}</p>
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

/**
 * Dialogue assessment: under the chosen answer the learner says how sure they are, links the answers they
 * relied on to their choice (supports or weakens), and can say what else they would want to know. Everything
 * here can be edited until Submit decision.
 */
export function DialogueReasoning({ c, asked, reasoning, onReasoning, confidence, onConfidence, needs, onNeeds, why, onWhy }: { c: PathwayCase; asked: CoachItem[]; reasoning: { itemId: string; bearing: Bearing }[]; onReasoning: (r: { itemId: string; bearing: Bearing }[]) => void; confidence: string; onConfidence: (v: string) => void; needs: string; onNeeds: (v: string) => void; why: string; onWhy: (v: string) => void }) {
  const set = (itemId: string, bearing: Bearing) => { const now = reasoning.find((r) => r.itemId === itemId); onReasoning(now?.bearing === bearing ? reasoning.filter((r) => r.itemId !== itemId) : [...reasoning.filter((r) => r.itemId !== itemId), { itemId, bearing }]); };
  return (
    <div className="mt-4 space-y-4 text-sm" data-dialogue-reasoning>
      <fieldset className="rounded-xl border bg-card p-3">
        <legend className="px-1 font-bold">Which finding most influenced your decision, and why?</legend>
        <p className="text-xs text-muted-foreground">Mark the answers you used and how each bears on your choice.</p>
        {asked.length === 0 && <p className="mt-2 text-muted-foreground" data-nothing-asked>You have not asked or checked anything yet.</p>}
        <ul className="mt-2 space-y-2">{asked.map((item) => { const now = reasoning.find((r) => r.itemId === item.id)?.bearing; return (
          <li key={item.id} className="rounded-lg border p-2" data-reason-item={item.id}>
            <details><summary className="cursor-pointer font-semibold text-navy">{item.label}</summary><p className="mt-1 text-muted-foreground">{neutralAnswer(c, item)}</p></details>
            <div className="mt-2 flex flex-wrap gap-2">{(["supports", "weakens"] as const).map((b) => <button key={b} type="button" aria-pressed={now === b} aria-label={`${b === "supports" ? "Supports" : "Weakens"} my choice: ${item.label}`} onClick={() => set(item.id, b)} className={cn("min-h-9 rounded-full border px-3 py-1 text-xs font-semibold", now === b ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{b === "supports" ? "Supports" : "Weakens"}</button>)}</div>
          </li>); })}</ul>
        <label className="mt-3 block font-semibold">Why?<Textarea aria-label="Your reasoning" className="mt-1 font-normal" rows={2} value={why} onChange={(e) => onWhy(e.target.value)} /></label>
      </fieldset>
      <details className="rounded-xl border bg-card p-3" open={Boolean(confidence || needs) || undefined} data-uncertainty>
        <summary className="cursor-pointer font-bold text-primary">Not sure? Say how sure you are and what else you would want</summary>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="How sure are you">{["Sure", "Fairly sure", "Unsure"].map((v) => <button key={v} type="button" role="radio" aria-checked={confidence === v} onClick={() => onConfidence(v)} className={cn("min-h-10 rounded-full border px-3 py-1.5", confidence === v ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{v}</button>)}</div>
        <label className="mt-3 block font-semibold">What else would you want to know?<Textarea aria-label="Further information wanted" className="mt-1 font-normal" rows={2} value={needs} onChange={(e) => onNeeds(e.target.value)} /></label>
      </details>
      <p className="text-xs text-muted-foreground">Editable until you press Submit decision. Then it is locked and scored.</p>
    </div>
  );
}

/** Dictation into a note, where the browser supports speech recognition. The audio is handled by the browser, not by PracticeLab. */
function DictateButton({ onText }: { onText: (t: string) => void }) {
  const [on, setOn] = useState(false);
  const Rec = typeof window === "undefined" ? undefined : ((window as unknown as Record<string, unknown>)["SpeechRecognition"] ?? (window as unknown as Record<string, unknown>)["webkitSpeechRecognition"]) as (new () => { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void }) | undefined;
  if (!Rec) return null;
  const start = () => { try { const r = new Rec(); r.lang = "en-GB"; r.interimResults = false; r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0]!.transcript).join(" ")); r.onend = () => setOn(false); r.onerror = () => setOn(false); setOn(true); r.start(); } catch { setOn(false); } };
  return <Button type="button" size="sm" variant="outline" aria-pressed={on} onClick={start} disabled={on} data-dictate><Mic aria-hidden />{on ? "Listening…" : "Speak a note"}</Button>;
}

/** A tap-to-choose list. Defined at module level so choosing does not rebuild the list and lose keyboard focus. */
function Picks({ legend, options, value, onChange }: { legend: string; options: CloseOption[]; value: string[]; onChange: (ids: string[]) => void }) {
  return <fieldset><legend className="text-lg font-bold">{legend}</legend><p className="text-xs text-muted-foreground">Tap all that apply.</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{options.map((o) => { const on = value.includes(o.id); return <button key={o.id} type="button" role="checkbox" aria-checked={on} onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])} className={cn("min-h-11 rounded-lg border p-2 text-left text-sm", on ? "border-primary bg-primary-soft font-semibold text-navy" : "border-border/70 bg-card")}>{o.text}</button>; })}</div></fieldset>;
}

/**
 * Closing the consultation by choosing: the finding that shaped the decision, the actions, and the safety-net
 * advice. No typing is needed. A note can be typed or dictated for the supervisor; it is not scored.
 */
export function CloseFields({ c, prompt, asked, shaped, onShaped, planPrompt, planOptions, planPicks, onPlanPicks, netOptions, netPicks, onNetPicks, note, onNote, rx, onRx }: { c: PathwayCase; prompt: string; asked: CoachItem[]; shaped: string; onShaped: (id: string) => void; planPrompt: string; planOptions: CloseOption[]; planPicks: string[]; onPlanPicks: (ids: string[]) => void; netOptions: CloseOption[]; netPicks: string[]; onNetPicks: (ids: string[]) => void; note: string; onNote: (v: string) => void; /** Whether a prescription is needed today; the question is only asked where the case can end in one. */ rx?: "" | "prescribe" | "none"; onRx?: (v: "prescribe" | "none") => void }) {
  return (
    <div className="mt-5 space-y-5" data-close-fields>
      <div>
        <label className="block text-lg font-bold" htmlFor="shaped-finding">{prompt}</label>
        <select id="shaped-finding" aria-label="Finding that shaped your decision" className="mt-2 w-full rounded-lg border bg-card p-2 text-sm" value={shaped} onChange={(e) => onShaped(e.target.value)}><option value="">Choose from what you found</option>{asked.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select>
        {shaped && <p className="mt-1 text-sm text-muted-foreground" data-shaped-answer>{neutralAnswer(c, asked.find((i) => i.id === shaped)!)}</p>}
      </div>
      <Picks legend={planPrompt} options={planOptions} value={planPicks} onChange={onPlanPicks} />
      {onRx && <fieldset data-rx-decision><legend className="text-lg font-bold">Does this patient need a prescription today?</legend><p className="text-xs text-muted-foreground">Choose one. You only write a prescription if you say yes.</p><div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Does this patient need a prescription today?">{([["prescribe", "Yes: start or change a medicine"], ["none", "No prescription today"]] as const).map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={rx === v} onClick={() => onRx(v)} className={cn("min-h-11 rounded-lg border p-2 text-left text-sm", rx === v ? "border-primary bg-primary-soft font-semibold text-navy" : "border-border/70 bg-card")}>{text}</button>)}</div></fieldset>}
      <Picks legend="What do you tell the patient to look out for?" options={netOptions} value={netPicks} onChange={onNetPicks} />
      <details open={Boolean(note) || undefined} data-close-note><summary className="cursor-pointer text-sm font-semibold text-primary">Add a note for your supervisor (optional, not scored)</summary><div className="mt-2 flex flex-wrap items-start gap-2"><Textarea aria-label="Note for your supervisor" className="min-w-0 flex-1" rows={2} value={note} onChange={(e) => onNote(e.target.value)} placeholder="Type, or use Speak a note" /><DictateButton onText={(t) => onNote(note ? `${note} ${t}` : t)} /></div></details>
    </div>
  );
}

/** Dialogue assessment result for one decision: three separate scores, then what is reported but not scored. */
export function DialogueVerdict({ review, noun }: { review: DecisionReview; noun: string }) {
  const d = review.dialogue!;
  const ok = review.outcome === "correct-complete";
  const total = d.keysAsked.length + d.keysMissed.length;
  const Line = ({ good, id, children }: { good: boolean; id: string; children: React.ReactNode }) => <li className="flex gap-2" data-score={id}>{good ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />}<span>{children}</span></li>;
  const mins = d.seconds !== undefined ? (d.seconds < 60 ? "under a minute" : `${Math.round(d.seconds / 60)} min`) : undefined;
  return (
    <div className={cn("rounded-xl border-l-4 p-4", ok ? "border-success bg-success-soft" : review.outcome === "correct-incomplete" ? "border-warning bg-warning-soft" : "border-destructive bg-destructive-soft")} data-assessment-verdict={review.outcome} data-dialogue-verdict>
      <p className="font-extrabold text-navy">{review.label}</p>
      <ul className="mt-2 space-y-1 text-sm font-semibold">
        <Line good={d.keysMissed.length === 0} id="gathering">Information gathering: {d.keysAsked.length} of {total} important questions asked</Line>
        <Line good={d.classificationCorrect} id="decision">{noun} {d.classificationCorrect ? "correct" : "not supported by the findings"}</Line>
        <Line good={d.reasoning === "shown"} id="reasoning">{reasoningLabel[d.reasoning]}</Line>
      </ul>
      {d.keysMissed.length > 0 && <details className="mt-3 text-sm" data-missed><summary className="cursor-pointer font-semibold text-primary">Important questions missed ({d.keysMissed.length})</summary><ul className="mt-1 list-disc space-y-1 pl-5">{d.keysMissed.map((k) => <li key={k.id}><span className="font-semibold">{k.label}.</span> {k.response.replace(/^This is the key (question|check)\. /, "")}</li>)}</ul></details>}
      <details className="mt-2 text-sm" data-links><summary className="cursor-pointer font-semibold text-primary">How you linked the answers to your choice</summary>{d.linked.length === 0 ? <p className="mt-1">You did not link any answer to your choice, so no reasoning credit is given.</p> : <ul className="mt-1 list-disc space-y-1 pl-5">{d.linked.map((l) => <li key={l.item.id}><span className="font-semibold">{l.item.label}</span>: you said it {l.bearing} your choice. {l.key ? (l.right ? "Agreed." : `It ${l.bearing === "supports" ? "weakens" : "supports"} it.`) : "This answer has limited bearing on this decision."}</li>)}</ul>}</details>
      <details className="mt-2 text-sm" data-reported>
        <summary className="cursor-pointer font-semibold text-primary">Reported for evaluation, not scored</summary>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li data-lower-relevance>Questions with limited relevance to this decision: {d.lowerRelevance.length ? d.lowerRelevance.map((i) => `“${i.label}”`).join("; ") : "none"}{d.lowerRelevance.length > 0 && " Some may still matter for safety or rapport."}</li>
          <li data-repeated>Repeated questions: {d.repeated.length ? d.repeated.map((i) => `“${i.label}”`).join("; ") : "none"}</li>
          {mins && <li data-time>Time taken: {mins}</li>}
          {d.confidence && <li>How sure you were: {d.confidence.toLowerCase()}</li>}
          {d.needs && <li>Further information you wanted: {d.needs}</li>}
        </ul>
      </details>
      {review.attempts > 1 && <p className="mt-2 text-xs text-muted-foreground" data-attempts>Scored on your first submission. Later attempts ({review.attempts - 1}) are recorded separately.</p>}
    </div>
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
      {review.reviewed.length > 0 && <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-primary" data-support>How the findings you opened {review.decisionCorrect ? "support the decision" : "bear on the decision"}</summary><ul className="mt-1 space-y-2 text-sm">{review.reviewed.map((m) => <li key={m.id}><span className="font-semibold">{label(m.id)}{review.cited === m.id ? " (the one you cited)" : ""}.</span> {m.why}</li>)}</ul></details>}
      {review.mode === "assessment" && review.attempts > 1 && <p className="mt-2 text-xs text-muted-foreground" data-attempts>Scored on your first answer. You have answered this {review.attempts} times.</p>}
      {review.mode === "guided" && <p className="mt-2 text-xs text-muted-foreground">Completed in Coached mode, with feedback at each step.</p>}
    </div>
  );
}

/** Three-part debrief: what you checked, what you decided, how you would explain it. */
export function AssessmentDebrief({ c, pilot, progress, onExplain, onReview, onFinish, onPractice }: { c: PathwayCase; pilot: AssessmentPilot; progress: CaseProgress; onExplain: (v: string) => void; onReview: (decisionId: string) => void; /** Skip the rest and finish now. */ onFinish?: () => void; /** Saves an answer to a local-practice question. */ onPractice?: (id: string, v: "know" | "ask") => void }) {
  const reviews = reviewCase(pilot, progress, c.id);
  const dialogue = reviews.some((r) => r.dialogue);
  const [tab, setTab] = useState<"result" | "checked" | "explain">("result");
  const tech = bpTechnique(c.id, progress.observations);
  const more = learnMore[c.id] ?? [];
  const take = takeAways[c.id];
  const checks = progress.practiceChecks ?? {};
  const hybrid = dialogue && reviews.some((r) => r.mode === "guided");
  const first = reviews[0];
  const firstRecord = first ? progress.decisionRecords.find((x) => x.decisionId === first.decisionId) : undefined;
  const summary = hybrid && first?.dialogue ? consultationSummary(c.id, first.dialogue, firstRecord?.asked ?? []) : undefined;
  const chosen = first ? pilot.decisions.find((d) => d.id === first.decisionId)?.options.find((o) => o.id === first.optionId) : undefined;
  const passed = assessmentPassed(reviews, pilot);
  const label = (id: string) => c.actions.find((a) => a.id === id)?.label ?? id;
  const mode = reviews.some((r) => r.mode === "guided") ? "guided" : "assessment";
  const explanation = progress.explanation ?? "";
  const coach = coachSummary(c.id, progress.coachPicks ?? []);
  return (
    <section className="space-y-5" aria-label="Assessment debrief" data-assessment-debrief={passed ? "complete" : "incomplete"}>
      <div>
        <div className="flex flex-wrap items-center gap-2">{!hybrid && <span className={cn("rounded-full px-3 py-1 text-sm font-bold", passed ? "bg-success-soft text-success-strong" : "bg-warning-soft text-navy")}>{passed ? "Assessment complete" : reviews.every((r) => r.outcome !== "not-correct") ? "Decisions correct · assessment incomplete" : "Assessment incomplete"}</span>}<span className="rounded-full bg-navy px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{mode === "guided" ? "Coached · assessed as you go" : dialogue ? "Dialogue assessment · pilot" : "Assessment mode · scored on first answers"}</span><PilotDraftBadge /></div>
        <h2 className="mt-3 text-2xl font-extrabold">{hybrid ? "Consultation debrief" : "Debrief"}</h2>
        {mode === "guided" && coach.picks > 0 && <p className="mt-1 text-sm" data-coach-summary>You found {coach.keysFound} of {coach.keys} key questions in {coach.picks} picks{coach.unhelpful ? `, ${coach.unhelpful} of them unhelpful` : ", none of them unhelpful"}.</p>}
      </div>

      {hybrid && first?.dialogue && summary && <div className="grid items-start gap-5 min-[900px]:grid-cols-[minmax(0,1fr)_21rem]" data-debrief-layout><div className="min-w-0 space-y-5">
        <div className={cn("rounded-xl border p-4", first.dialogue.classificationCorrect ? "border-success bg-success-soft" : "border-destructive bg-destructive-soft")} data-card="decision" data-correct={first.dialogue.classificationCorrect ? "yes" : "no"}>
          <p className={cn("flex items-center gap-2 text-xl font-extrabold", first.dialogue.classificationCorrect ? "text-success-strong" : "text-destructive")}>{first.dialogue.classificationCorrect ? <CheckCircle2 className="size-6" aria-hidden /> : <XCircle className="size-6" aria-hidden />}{pilot.nouns[first.decisionId] ?? "Decision"} {first.dialogue.classificationCorrect ? "correct" : "not supported"}</p>
          <p className="mt-1">{first.dialogue.classificationCorrect ? pilot.correctLine : `You chose “${chosen?.text}”. ${chosen?.feedback ?? ""}`}</p>
        </div>
        <div className={cn("rounded-xl border p-4", summary.complete ? "border-success bg-success-soft" : "border-warning bg-warning-soft")} data-card="consultation" data-complete={summary.complete ? "yes" : "no"}>
          <p className={cn("flex items-center gap-2 text-xl font-extrabold", summary.complete ? "text-success-strong" : "text-navy")}>{summary.complete ? <CheckCircle2 className="size-6" aria-hidden /> : <AlertTriangle className="size-6 text-warning" aria-hidden />}Consultation {summary.complete ? "complete" : "incomplete"}</p>
          {summary.complete ? <p className="mt-1">You asked the important questions and followed up what the patient told you.</p> : summary.gaps.map((g) => <p key={g} className="mt-1">{g}</p>)}
        </div>
        {summary.practise.length > 0 && <div className="rounded-xl bg-primary-soft p-4" data-card="practise"><p className="text-xl font-extrabold text-primary">Practise next</p>{summary.practise.map((x) => <p key={x} className="mt-1">{x}</p>)}</div>}
        {(() => { const rubric = firstRecord ? rubricScores(c.id, pilot, firstRecord) : undefined; if (!rubric) return null; const tone = ["bg-destructive text-white", "bg-warning text-navy", "bg-success text-white"]; return (
          <div className="rounded-xl border bg-card p-4" data-rubric>
            <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="text-xl font-extrabold text-navy">Consultation score</p><p className="text-lg font-extrabold text-navy" data-rubric-total>{rubric.total} / {rubric.max}</p></div>
            <ul className="mt-2 divide-y text-sm">{rubric.rows.map((r) => <li key={r.id} className="flex items-start gap-3 py-2" data-rubric-row={r.id} data-rubric-score={r.score}><span className={cn("grid size-7 shrink-0 place-items-center rounded-md text-sm font-extrabold", tone[r.score])} aria-label={`Score ${r.score} of 2`}>{r.score}</span><span className="min-w-0"><span className="block font-semibold text-navy">{r.criterion}</span><span className="block text-muted-foreground">{r.note}</span></span></li>)}</ul>
            <details className="mt-2 text-xs text-muted-foreground"><summary className="cursor-pointer font-semibold text-primary">How this is scored</summary><p className="mt-1">Each line is scored 0, 1 or 2 from the practice consultation form. Every line is scored from what you asked and what you chose. Nothing depends on typing. Not assessed here: {rubricNotAssessed.join("; ").toLowerCase()}.</p></details>
          </div>); })()}
        </div><aside className="min-w-0 space-y-5" aria-label="Take away and evidence">
        {take && <div className="rounded-xl border bg-card p-4" data-card="take-away">
          <p className="text-xl font-extrabold text-navy">Take away</p>
          <p className="text-sm font-semibold text-muted-foreground">{take.title}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">{take.points.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="mt-2 text-sm" data-take-source>{(take.sources ?? [take.source]).map((s, n) => <span key={s.url + n}>{n > 0 && "; "}<a className="font-semibold text-primary underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> · {s.source}</span>)}</p>
          <div className="mt-4 border-t pt-3" data-practice-checks>
            <p className="text-lg font-bold text-navy">In your practice</p>
            <p className="text-xs text-muted-foreground">Not scored. Tap one for each.</p>
            <ul className="mt-2 space-y-3">{take.practice.map((q) => <li key={q.id} data-practice={q.id}>
              <p className="text-sm font-semibold">{q.ask}</p>
              <div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label={q.ask}>{([["know", "I know this"], ["ask", "I’ll find out"]] as const).map(([v, text]) => <button key={v} type="button" role="radio" aria-checked={checks[q.id] === v} onClick={() => onPractice?.(q.id, v)} className={cn("min-h-11 rounded-lg border px-3 text-sm", checks[q.id] === v ? "border-primary bg-primary-soft font-semibold text-navy" : "border-border/70 bg-card")}>{text}</button>)}</div>
            </li>)}</ul>
            {Object.values(checks).includes("ask") && <p className="mt-3 rounded-lg bg-primary-soft p-2 text-sm" data-practice-ask>Ask your supervising pharmacist or GP before your next clinic: {take.practice.filter((q) => checks[q.id] === "ask").length} to find out.</p>}
          </div>
        </div>}
        <details data-review-evidence>
          <summary className="cursor-pointer font-semibold text-primary underline">Review evidence</summary>
          <div className="mt-3 space-y-3 text-sm">
            <DialogueVerdict review={first} noun={pilot.nouns[first.decisionId] ?? "Decision"} />
            {chosen && <p><span className="font-semibold">Why:</span> {pilot.decisions[0]!.options.find((o) => o.quality === "best")?.feedback}</p>}
            {([["Your plan", closePlan[c.id] ?? [], firstRecord?.planPicks ?? []], ["Your safety-net advice", closeSafetyNet[c.id] ?? [], firstRecord?.netPicks ?? []]] as [string, CloseOption[], string[]][]).map(([title, options, picks]) => <div key={title} data-picked={title}><p className="font-semibold">{title}</p>{picks.length === 0 ? <p className="text-muted-foreground">Nothing chosen.</p> : <ul className="mt-1 space-y-1">{options.filter((o) => picks.includes(o.id)).map((o) => <li key={o.id} className="flex gap-2">{o.quality === "right" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden /> : <XCircle className={cn("mt-0.5 size-4 shrink-0", o.quality === "unsafe" ? "text-destructive" : "text-warning")} aria-hidden />}<span><span className="font-semibold">{o.text}.</span> {o.why}</span></li>)}</ul>}{options.some((o) => o.quality === "right" && !picks.includes(o.id)) && <p className="mt-1 text-muted-foreground">Also worth doing: {options.filter((o) => o.quality === "right" && !picks.includes(o.id)).map((o) => o.text.toLowerCase()).join("; ")}.</p>}</div>)}
            {firstRecord?.plan && <p className="rounded-lg bg-muted p-2"><span className="font-semibold">Your note:</span> {firstRecord.plan}</p>}
            <details data-model-explanation><summary className="cursor-pointer font-semibold text-primary">Compare with a model plan</summary><p className="mt-2 leading-relaxed">“{pilot.modelExplanation}”</p></details>
            <Button size="sm" variant="outline" onClick={() => onReview(first.decisionId)}>Try the decision again</Button>
          </div>
        </details>
      </aside></div>}

      <div hidden={hybrid} className="grid overflow-hidden rounded-xl border sm:grid-cols-3" role="tablist" aria-label="Debrief sections">
        {([["result", "Your result"], ["checked", "What you checked"], ["explain", "Explain it"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("min-h-11 px-3 py-2 text-sm font-bold", tab === id ? "bg-primary text-primary-foreground" : "bg-card text-navy")}>{label}</button>)}
      </div>

      <GlossCard hidden={hybrid || tab !== "checked"} data-debrief-panel="checked">
        <h3 className="text-lg font-bold">What you checked</h3>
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

      <GlossCard hidden={hybrid || tab !== "result"} data-debrief-panel="result">
        <h3 className="text-lg font-bold">What you decided</h3>
        {pilot.decisions.map((d) => { const r = reviews.find((x) => x.decisionId === d.id); const o = d.options.find((x) => x.id === (r?.optionId ?? progress.decisions[d.id])); const record = progress.decisionRecords.find((x) => x.decisionId === d.id && x.optionId === r?.optionId); return (
          <div key={d.id} className="mt-4 border-t pt-3 first:border-t-0" data-decided={d.id}>
            <p className="font-semibold text-navy">{d.prompt}</p>
            <p className="mt-1 text-sm"><span className="font-semibold">You chose:</span> {o?.text}</p>
            {r && <div className="mt-2">{r.dialogue ? <DialogueVerdict review={r} noun={pilot.nouns[d.id] ?? "Decision"} /> : <AssessmentVerdict c={c} review={r} />}</div>}
            {record?.reflection && <p className="mt-2 rounded-lg bg-muted p-2 text-sm"><span className="font-semibold">Your reason (not scored):</span> {record.reflection}</p>}
            <Button className="mt-2" size="sm" variant="outline" onClick={() => onReview(d.id)}>Review teaching or try again</Button>
          </div>); })}
      </GlossCard>

      <GlossCard hidden={hybrid || tab !== "explain"} data-debrief-panel="explain">
        <h3 className="text-lg font-bold">How you would explain it</h3>
        <p className="mt-2 rounded-2xl rounded-tl-sm border bg-primary-soft p-3 font-semibold text-navy">{pilot.explainPrompt}</p>
        <label className="mt-3 block text-sm font-semibold">Your explanation, in plain words<Textarea aria-label="Your explanation to the patient" className="mt-1 font-normal" rows={4} value={explanation} onChange={(e) => onExplain(e.target.value)} /></label>
        <p className="mt-1 text-xs text-muted-foreground">Not scored. Saved for supervision.</p>
        <details className="mt-3" data-model-explanation><summary className="cursor-pointer font-semibold text-primary">Compare with a model explanation</summary><p className="mt-2 text-sm leading-relaxed">“{pilot.modelExplanation}”</p></details>
      </GlossCard>
      {tech && <div className="rounded-xl border bg-card p-3 text-sm" data-bp-technique><p className="font-bold text-navy">Your blood pressure measurement <span className="font-normal text-muted-foreground">(reported, not scored)</span></p><ul className="mt-1 space-y-1">{([["Position", tech.position], ["Cuff size", tech.cuff], ...(tech.measured ? [[`Reading ${tech.sys}/${tech.dia} mmHg (true reading ${tech.actual})`, tech.reading] as [string, boolean]] : [])] as [string, boolean][]).map(([label, ok]) => <li key={label} className="flex gap-2">{ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-strong" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />}{label}</li>)}</ul><details className="mt-2"><summary className="cursor-pointer font-semibold text-primary">How to measure blood pressure</summary><div className="mt-2"><TechniqueCards ids={["seated"]} /></div></details></div>}
      {more.length > 0 && <div className="text-sm" data-learn-more><p className="font-bold text-navy">Learn more <span className="font-normal text-muted-foreground">(optional)</span></p><ul className="mt-1 space-y-1">{more.map((m) => <li key={m.url}><a className="font-semibold text-primary underline" href={m.url} target="_blank" rel="noreferrer">{m.title}</a> · {m.source}</li>)}</ul></div>}
      {onFinish && <Button variant="outline" onClick={onFinish} data-finish-now>Finish now</Button>}
    </section>
  );
}
