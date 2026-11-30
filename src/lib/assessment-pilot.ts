// Guided / Assessment pilot on hypertension case 4 (DRAFT — pending clinical review).
// Guided keeps the "request this first" prompts. Assessment lets the learner decide what to open, then
// judges two things separately: was the decision defensible, and were the essential findings reviewed?
// Opening a finding shows it was reviewed on screen; the unscored reflection shows how it was used.
import type { Decision, PathwayCase } from "./data";
import type { CaseProgress } from "./store";
import type { ReleaseSwitch } from "./topics";

/** RELEASE SWITCH. While draft, only the educator view gets the pilot; learners keep the current case. */
export const ASSESSMENT_PILOT_RELEASE = { status: "draft" } as ReleaseSwitch;

export type CaseMode = "guided" | "assessment";
export interface EssentialFinding { id: string; why: string }
export interface AssessmentPilot {
  decisions: Decision[];
  /** Findings that must be reviewed for each decision, with why each mattered. */
  essential: Record<string, EssentialFinding[]>;
  reflectionPrompt: string;
  explainPrompt: string;
  modelExplanation: string;
}

const src = { step4: "NICE NG136 · step 4 and resistant hypertension", aki: "NICE NG148 · acute kidney injury; NICE NG203", adherence: "NICE NG136 · supporting adherence" };
const opt = (id: string, text: string, quality: "best" | "acceptable" | "unsafe", feedback: string, source: string, consequence: string) => ({ id, text, quality, feedback, source, consequence });

const complex: AssessmentPilot = {
  decisions: [
    { id: "c4-evidence", prompt: "What does the evidence so far support?", context: "Decide what the findings show before deciding what to do.", requires: ["adherence", "otc", "home"], evidence: ["nice-ng136"], options: [
      opt("a", "Not yet resistant hypertension: other explanations have not been excluded", "best", "Resistant hypertension needs BP above target on optimal tolerated doses with adherence confirmed. She misses about three doses a week, takes regular ibuprofen and her home diary is incomplete, so resistance is not established.", src.step4, "You look for the reversible causes first."),
      opt("b", "Resistant hypertension: three medicines at full dose have failed", "unsafe", "Three medicines are prescribed, but she is not taking them all, and an NSAID is raising her BP. Labelling this resistant leads straight to a fourth drug she may not need.", src.step4, "The wrong label drives hazardous escalation."),
      opt("c", "White-coat effect: clinic readings overstate her blood pressure", "acceptable", "Her readings are unreliable, but home values reach 174/98, so this is not simply a clinic effect. It also leaves the missed doses and the NSAID unexplained.", "NICE NG136 · measuring blood pressure", "Part of the picture is missed."),
      opt("d", "Secondary hypertension: sleep apnoea or kidney disease is the cause", "acceptable", "Snoring and falling kidney function deserve attention, but missed doses and an NSAID are simpler explanations to deal with before attributing her BP to a secondary cause.", src.step4, "A likelier cause is left in place."),
    ] },
    { id: "c4-action", prompt: "What do you do next?", context: "Choose the action that follows from your assessment.", requires: ["bloods", "otc", "adherence"], evidence: ["nice-ng136"], options: [
      opt("a", "Stop the ibuprofen, address the side effects behind missed doses and repeat U&Es this week", "best", "Each step removes a reversible cause. eGFR has fallen from 49 to 38 with potassium 5.2 on an NSAID, ACE inhibitor and diuretic, so kidney function needs rechecking within days. Then arrange structured home readings.", src.aki, "BP is reassessed on a safer regimen she can take."),
      opt("b", "Add spironolactone as a fourth medicine and review her blood pressure in a month", "unsafe", "With potassium 5.2 and eGFR 38, spironolactone risks dangerous hyperkalaemia. NICE considers it only when potassium is 4.5 mmol/L or less, and only once resistance is confirmed.", src.step4, "Hyperkalaemia and kidney injury become more likely."),
      opt("c", "Refer to the hypertension clinic and leave her treatment unchanged in the meantime", "acceptable", "Specialist input is reasonable with her kidney function and history, but the ibuprofen and falling eGFR cannot wait for a clinic appointment. Act on them now and refer alongside.", src.step4, "The kidney risk continues while she waits."),
      opt("d", "Increase the indapamide dose and recheck her blood pressure in a month", "unsafe", "She already skips indapamide because of nocturia, and her sodium is 133 with a falling eGFR. More diuretic adds harm without fixing why her BP is high.", src.aki, "Sodium and kidney function worsen."),
    ] },
  ],
  essential: {
    "c4-evidence": [
      { id: "adherence", why: "She misses about three doses a week. Resistant hypertension cannot be diagnosed until medicines are actually being taken." },
      { id: "otc", why: "Regular ibuprofen raises blood pressure and blunts her medicines. It only comes to light if you ask about over-the-counter analgesics." },
      { id: "home", why: "Her home readings range from 126/76 to 174/98 with gaps, so her true blood pressure is not yet known." },
    ],
    "c4-action": [
      { id: "bloods", why: "eGFR has fallen from 49 to 38 with potassium 5.2. This rules out spironolactone and makes an early repeat of U&Es essential." },
      { id: "otc", why: "The ibuprofen is the most easily reversible cause, and with an ACE inhibitor and diuretic it is harming her kidneys." },
      { id: "adherence", why: "Ankle swelling and nocturia are why she misses doses. The plan only works if it deals with them." },
    ],
  },
  reflectionPrompt: "Which finding most influenced your decision, and what are you still unsure about?",
  explainPrompt: "She asks again: “I’m taking all these tablets. Why is my blood pressure still high?” What do you tell her?",
  modelExplanation: "Your tablets can only work on the days you take them, and the swollen ankles and night-time trips to the toilet have understandably made that hard. The ibuprofen for your knee also pushes blood pressure up and is putting a strain on your kidneys. So before adding another tablet, I’d like to change the ibuprofen for something safer, sort out those side effects, repeat your kidney blood test this week and get a week of proper home readings. Then we’ll know what your blood pressure really is and what you actually need.",
};

export const assessmentPilots: Record<string, AssessmentPilot> = { complex };
export const assessmentPilotFor = (caseId: string, educatorView: boolean): AssessmentPilot | undefined =>
  ASSESSMENT_PILOT_RELEASE.status === "approved" || educatorView ? assessmentPilots[caseId] : undefined;

/** The case as the pilot presents it: two single-purpose decisions; the history is shown once (in the summary). */
export const pilotCase = (c: PathwayCase, pilot: AssessmentPilot): PathwayCase => ({ ...c, decisions: pilot.decisions, initialFacts: c.initialFacts.filter((f) => f.label !== "History") });

export type DecisionOutcome = "correct-complete" | "correct-incomplete" | "not-correct";
export interface DecisionReview { decisionId: string; mode: CaseMode; outcome: DecisionOutcome; label: string; missed: EssentialFinding[]; reviewed: EssentialFinding[] }
export const outcomeLabel: Record<DecisionOutcome, string> = {
  "correct-complete": "Decision correct · assessment complete",
  "correct-incomplete": "Decision correct · assessment incomplete",
  "not-correct": "Decision needs another look",
};
/**
 * The pass rule for one decision: a defensible (best) answer AND every essential finding opened before
 * committing. A correct answer with a skipped finding is "Decision correct · assessment incomplete".
 */
export function reviewDecision(pilot: AssessmentPilot, decisionId: string, optionId: string | undefined, sought: string[], mode: CaseMode): DecisionReview {
  const d = pilot.decisions.find((x) => x.id === decisionId);
  const essential = pilot.essential[decisionId] ?? [];
  const missed = essential.filter((e) => !sought.includes(e.id));
  const reviewed = essential.filter((e) => sought.includes(e.id));
  const correct = d?.options.find((o) => o.id === optionId)?.quality === "best";
  const outcome: DecisionOutcome = !correct ? "not-correct" : missed.length ? "correct-incomplete" : "correct-complete";
  return { decisionId, mode, outcome, label: outcomeLabel[outcome], missed, reviewed };
}
/** Latest committed record per decision, reviewed against the pass rule. */
export function reviewCase(pilot: AssessmentPilot, progress: CaseProgress): DecisionReview[] {
  return pilot.decisions.flatMap((d) => {
    const record = [...progress.decisionRecords].reverse().find((r) => r.decisionId === d.id && progress.decisions[d.id] === r.optionId);
    return record ? [reviewDecision(pilot, d.id, record.optionId, record.sought, record.mode ?? "guided")] : [];
  });
}
export const assessmentPassed = (reviews: DecisionReview[], pilot: AssessmentPilot) => reviews.length === pilot.decisions.length && reviews.every((r) => r.outcome === "correct-complete");
