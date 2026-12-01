// Guided / Assessment pilot on hypertension case 4 (DRAFT — pending clinical review).
// Coached gives an immediate response to every question. Assessment gives no prompts and no feedback until
// the debrief, then scores two things separately on the FIRST answer: was the decision defensible, and was
// the evidence reviewed and used (essential findings opened, and the finding the learner cites supports it)?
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
  /** What each decision is called in results, e.g. "Classification" or "Action". */
  nouns: Record<string, string>;
  explainPrompt: string;
  modelExplanation: string;
}

const src = { step4: "NICE NG136 · step 4 and resistant hypertension", aki: "NICE NG148 · acute kidney injury; NICE NG203", adherence: "NICE NG136 · supporting adherence" };
const opt = (id: string, text: string, quality: "best" | "acceptable" | "unsafe", feedback: string, source: string, consequence: string) => ({ id, text, quality, feedback, source, consequence });

const complex: AssessmentPilot = {
  decisions: [
    { id: "c4-evidence", prompt: "Which classification is best supported at this point?", context: "Decide what the findings show before deciding what to do.", requires: ["adherence", "otc", "home"], evidence: ["nice-ng136"], options: [
      opt("a", "Resistant hypertension remains unconfirmed", "best", "Resistant hypertension needs BP above target on optimal tolerated doses with adherence confirmed. She misses about three doses a week, takes regular ibuprofen and her home diary is incomplete, so resistance is not established.", src.step4, "You look for the reversible causes first."),
      opt("b", "Resistant hypertension is confirmed", "unsafe", "Three medicines are prescribed, but she is not taking them all, and an NSAID is raising her BP. Labelling this resistant leads straight to a fourth drug she may not need.", src.step4, "The wrong label drives hazardous escalation."),
      opt("c", "White-coat hypertension is the best explanation", "acceptable", "Her readings are unreliable, but home values reach 174/98, so this is not simply a clinic effect. It also leaves the missed doses and the NSAID unexplained.", "NICE NG136 · measuring blood pressure", "Part of the picture is missed."),
      opt("d", "Secondary hypertension is the best explanation", "acceptable", "Snoring and falling kidney function deserve attention, but missed doses and an NSAID are simpler explanations to deal with before attributing her BP to a secondary cause.", src.step4, "A likelier cause is left in place."),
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
  reflectionPrompt: "Which finding most influenced your decision, and why?",
  nouns: { "c4-evidence": "Classification", "c4-action": "Action" },
  explainPrompt: "She asks again: “I’m taking all these tablets. Why is my blood pressure still high?” What do you tell her?",
  modelExplanation: "Your tablets can only work on the days you take them, and the swollen ankles and night-time trips to the toilet have understandably made that hard. The ibuprofen for your knee also pushes blood pressure up and is putting a strain on your kidneys. So before adding another tablet, I’d like to change the ibuprofen for something safer, sort out those side effects, repeat your kidney blood test this week and get a week of proper home readings. Then we’ll know what your blood pressure really is and what you actually need.",
};

export const assessmentPilots: Record<string, AssessmentPilot> = { complex };
// ---- The patient record shown before the consultation (DRAFT — pending clinical review) ----
/** A simulated clinic letter, laid out as the document a GP practice would receive. Entirely fictional. */
export interface ClinicLetter { id: string; title: string; from: string; department: string; address: string[]; date: string; to: string; diagnoses: string[]; examination: string[]; results: string[]; recommendations: string[] }
export interface PatientRecord {
  /** How the visit appears in the clinic list. */
  appointment: { time: string; reason: string };
  problems: string[];
  medicines: { name: string; directions: string }[];
  /** What the repeat list cannot tell you. */
  medicinesNote: string;
  results: { when: string; text: string }[];
  letters: ClinicLetter[];
  /** Observations already on the record from earlier visits. */
  observations: { when: string; text: string }[];
}
/**
 * The record holds only what a GP system would show before she walks in. It deliberately leaves out what
 * has to be asked or checked today: what she actually takes, what she buys herself, and today's bloods.
 */
export const patientRecords: Record<string, PatientRecord> = {
  complex: {
    appointment: { time: "10:20", reason: "Blood pressure review" },
    problems: ["Hypertension", "Type 2 diabetes", "CKD stage 3", "Previous heart attack"],
    medicines: [
      { name: "Ramipril 10 mg capsules", directions: "One daily" },
      { name: "Amlodipine 10 mg tablets", directions: "One daily" },
      { name: "Indapamide 2.5 mg tablets", directions: "One each morning" },
      { name: "Bisoprolol 2.5 mg tablets", directions: "One daily" },
      { name: "Atorvastatin 80 mg tablets", directions: "One daily" },
      { name: "Aspirin 75 mg dispersible tablets", directions: "One daily" },
      { name: "Metformin 500 mg tablets", directions: "One twice daily" },
    ],
    medicinesNote: "Prescribed items only.",
    results: [
      { when: "Three months ago", text: "eGFR 49 mL/min/1.73 m²" },
      { when: "Since then", text: "No blood tests on record" },
    ],
    letters: [{
      id: "cardiology", title: "Cardiology clinic letter",
      from: "Dr A. Sample, Consultant Cardiologist", department: "Cardiology Outpatients",
      address: ["Northfield General Hospital (fictional)", "1 Example Road, Northfield NF1 0AA"],
      date: "Nine months ago", to: "The GP, Riverside Medical Practice (fictional)",
      diagnoses: ["Previous myocardial infarction", "Hypertension", "Type 2 diabetes", "Chronic kidney disease stage 3"],
      examination: ["BP 158/88 mmHg seated; pulse 62, regular", "Heart sounds normal; chest clear", "Mild ankle swelling on both sides"],
      results: ["Echocardiogram: left ventricular systolic function preserved", "eGFR 49 mL/min/1.73 m²"],
      recommendations: ["Continue bisoprolol 2.5 mg, atorvastatin 80 mg and aspirin 75 mg long term.", "Blood pressure remains above target. Please review and optimise treatment in primary care.", "Repeat U&Es within three months.", "Discharged from cardiology follow-up."],
    }],
    observations: [{ when: "Three months ago", text: "Clinic BP 162/90 mmHg · weight 78 kg" }],
  },
};

/**
 * Observations the learner may choose to take in the visit (DRAFT — pending clinical review). Nothing here is
 * compulsory. Measuring BP asks for the position and cuff first, then the learner reads the cuff sounds.
 */
export interface VisitObservations {
  bp: { systolic: number; diastolic: number; heartRate: number; recorded: string; arm: string; positions: { id: string; text: string; right?: boolean }[]; cuffs: { id: string; text: string; right?: boolean }[] };
  body: { weightKg: number; heightM: number };
}
export const visitObservations: Record<string, VisitObservations> = {
  complex: {
    bp: { systolic: 166, diastolic: 92, heartRate: 72, recorded: "Reading taken by the healthcare assistant today: 166/92 mmHg, seated.", arm: "Her upper arm measures 34 cm round.",
      positions: [{ id: "couch", text: "Sitting on the couch edge, legs hanging, arm at her side" }, { id: "chair", text: "In a chair, back supported, feet flat, arm supported at heart level", right: true }, { id: "standing", text: "Standing, arm held out" }],
      cuffs: [{ id: "small", text: "Small adult cuff (arm 17 to 22 cm)" }, { id: "standard", text: "Standard adult cuff (arm 22 to 32 cm)" }, { id: "large", text: "Large adult cuff (arm 32 to 42 cm)", right: true }] },
    body: { weightKg: 78, heightM: 1.62 },
  },
};
export const bmi = (b: { weightKg: number; heightM: number }) => Math.round((b.weightKg / (b.heightM * b.heightM)) * 10) / 10;
export interface ObservationsTaken { bpRecorded?: boolean; position?: string; cuff?: string; sys?: number; dia?: number; body?: boolean }
/** BP technique for the debrief: position, cuff, and whether the reading was within 4 mmHg. Reported, not scored. */
export function bpTechnique(caseId: string, o: ObservationsTaken | undefined) {
  const v = visitObservations[caseId]?.bp;
  if (!v || !o || !o.position) return undefined;
  const near = (a: number, b?: number) => b !== undefined && Math.abs(a - b) <= 4;
  return { position: Boolean(v.positions.find((x) => x.id === o.position)?.right), cuff: Boolean(v.cuffs.find((x) => x.id === o.cuff)?.right), measured: o.sys !== undefined, reading: near(v.systolic, o.sys) && near(v.diastolic, o.dia), sys: o.sys, dia: o.dia, actual: `${v.systolic}/${v.diastolic}` };
}
/** One or two places to read more, offered at the end. Never required. */
export const learnMore: Record<string, { title: string; source: string; url: string }[]> = {
  complex: [
    { title: "Hypertension in adults: diagnosis and management (NG136)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng136" },
    { title: "How to measure your blood pressure at home", source: "British Heart Foundation", url: "https://www.bhf.org.uk/informationsupport/heart-matters-magazine/medical/tests/blood-pressure-measuring-at-home" },
  ],
};

// ---- Coached mode (replaces Guided in the pilot): a question bank per stage, with an immediate response ----
export type CoachKind = "key" | "useful" | "distractor";
/** One thing the learner can ask or check. Key and useful items open a real finding; distractors only respond. */
export interface CoachItem { id: string; label: string; kind: CoachKind; actionId?: string; response: string; /** What a check or test shows, stated plainly with no interpretation (DRAFT). Used when the coach is silent. */ result?: string; /** What the patient says in reply (DRAFT). Only for things said to her; checks and results have none. */ say?: string }
export interface CoachStage { id: string; decisionId: string; title: string; intro: string; bank: CoachItem[] }
const item = (id: string, kind: CoachKind, label: string, response: string, actionId?: string): CoachItem => ({ id, kind, label, response, ...(actionId ? { actionId } : {}), ...(coachReplies[id] ? { say: coachReplies[id] } : {}), ...(coachResults[id] ? { result: coachResults[id] } : {}) });

/** The patient's spoken replies in case 4 (DRAFT — pending clinical review). Every question put to her gets one, helpful or not, so the voice never gives the answer away. */
export const coachReplies: Record<string, string> = {
  "ask:family": "My mum had it, yes. Most of my family do.",
  "ask:adherence": "Honestly? I skip the amlodipine when my ankles swell up. And the water tablet has me up all night, so I leave that one too. Probably three doses a week.",
  "ask:duration": "Oh, years now. Since well before my heart attack.",
  "ask:symptoms": "I get a bit dizzy when I stand up sometimes. No chest pain, no bad headaches, and my breathing and eyesight are fine.",
  "ask:fourth": "Another one? I’d rather not, if I’m honest. I struggle with the ones I’ve got.",
  "med:otc": "Only ibuprofen, for my knee. The 400 milligram ones, three times a day, most days. About six weeks now.",
  "med:brand": "I don’t mind which brand it is. They all look the same to me.",
  "med:reconcile": "The ramipril and amlodipine I take in the morning, with my heart tablets and the metformin. The indapamide I often take at bedtime.",
  "res:secondary": "I’m told I snore something terrible. And I do nod off in the afternoons.",
  "res:lifestyle": "I live on ready meals, really. My knee stops me doing much. What I want most is fewer side effects."
};
/** What each check or test shows in case 4, with no interpretation (DRAFT — pending clinical review). */
export const coachResults: Record<string, string> = {
  "med:repeat": "Her next repeat prescription is due in nine days.",
  "obs:repeat": "Third clinic reading: 164/90 mmHg.",
  "obs:home": "Home diary: readings from 126/76 to 174/98 mmHg. Several days are missing and the times vary.",
  "obs:standing": "166/92 mmHg seated, 148/84 mmHg standing. She feels slightly dizzy.",
  "obs:legs": "No leg cuff is available in the room today.",
  "res:cxr": "Chest X-ray requested. There is no result today.",
  "res:bloods": "eGFR 38 (was 49), potassium 5.2, sodium 133 mmol/L. Urine ACR 12 mg/mmol.",
  "res:lipids": "Lipids requested. There is no result today.",
};
export const coachStages: Record<string, CoachStage[]> = {
  complex: [
    { id: "ask", decisionId: "c4-evidence", title: "Ask the patient", intro: "She tells you she takes a lot of tablets. What do you ask?", bank: [
      item("ask:family", "distractor", "Does high blood pressure run in your family?", "Reasonable at diagnosis, but it does not explain why her blood pressure is high on three medicines today."),
      item("ask:adherence", "key", "How often do you manage to take each tablet?", "This is the key question. She misses about three doses a week because of side effects, so you cannot call this resistant until she is taking them.", "adherence"),
      item("ask:duration", "distractor", "How long have you had high blood pressure?", "Background only. It will not tell you why treatment is failing now."),
      item("ask:symptoms", "useful", "Any dizziness, chest pain, breathlessness or severe headache?", "A good safety check. No urgent symptoms, but she is sometimes dizzy on standing: remember that before adding treatment.", "symptoms"),
      item("ask:fourth", "distractor", "Would you be willing to take a fourth tablet?", "Too soon. You do not yet know why the first three are not working."),
    ] },
    { id: "medicines", decisionId: "c4-evidence", title: "Check her medicines", intro: "You have her repeat list in front of you. What else do you check?", bank: [
      item("med:repeat", "distractor", "Check when her repeat prescription is next due", "Administrative. It does not show what she actually takes."),
      item("med:reconcile", "useful", "Go through each prescribed medicine, dose and timing", "Useful. She takes indapamide at bedtime, which explains the night-time trips to the toilet.", "meds"),
      item("med:otc", "key", "Do you take anything you buy yourself, such as painkillers?", "This is the key question. Regular ibuprofen raises blood pressure and blunts her medicines, and it only comes to light if you ask.", "otc"),
      item("med:brand", "distractor", "Ask whether she would prefer a different brand", "Brand is not the problem. Find out what she is taking and what might interfere."),
    ] },
    { id: "readings", decisionId: "c4-evidence", title: "Check her readings", intro: "Clinic BP is 166/92. What do you look at?", bank: [
      item("obs:repeat", "distractor", "Repeat the clinic reading until it comes down", "Repeating until you get a lower number is not a valid measurement and says nothing about her usual blood pressure."),
      item("obs:home", "key", "Look at her home BP diary and how she measures", "This is the key check. Her home readings range from 126/76 to 174/98 with gaps, so her true blood pressure is not yet known.", "home"),
      item("obs:standing", "useful", "Measure her blood pressure standing", "Useful. It falls to 148/84 with mild dizziness, so take care before adding treatment.", "standing"),
      item("obs:legs", "distractor", "Measure blood pressure in both legs", "Not indicated here. It will not explain poor control on treatment."),
    ] },
    { id: "results", decisionId: "c4-action", title: "Check results and causes", intro: "Before you act, what do you need to see?", bank: [
      item("res:cxr", "distractor", "Request a chest X-ray", "No symptom or sign calls for it, and it will not guide your next step."),
      item("res:secondary", "useful", "Ask about snoring, daytime sleepiness and other secondary causes", "Useful. Snoring and sleepiness suggest sleep apnoea, worth pursuing once the reversible causes are dealt with.", "secondary"),
      item("res:bloods", "key", "Check kidney function, potassium and sodium", "This is the key check. eGFR has fallen from 49 to 38 with potassium 5.2, which rules out spironolactone and needs an early repeat.", "bloods"),
      item("res:lipids", "distractor", "Check her cholesterol today", "Worth knowing for her overall risk, but she already takes a high-dose statin and it will not change today's plan."),
      item("res:lifestyle", "useful", "Ask about salt, alcohol and what matters to her", "Useful. High-salt convenience meals add to the problem, and she wants fewer side effects.", "lifestyle"),
    ] },
  ],
};
/** Picks so far against a stage: which items are answered, whether the key ones are found, and the unhelpful count. */
export function stageState(stage: CoachStage, picks: string[]) {
  const picked = stage.bank.filter((i) => picks.includes(i.id));
  const keys = stage.bank.filter((i) => i.kind === "key");
  return { picked, complete: keys.every((k) => picks.includes(k.id)), unhelpful: picked.filter((i) => i.kind === "distractor").length };
}
/** Summary for the debrief: how many picks it took to find every key question. */
export function coachSummary(caseId: string, picks: string[]) {
  const all = (coachStages[caseId] ?? []).flatMap((s) => s.bank);
  const made = all.filter((i) => picks.includes(i.id));
  return { picks: made.length, unhelpful: made.filter((i) => i.kind === "distractor").length, keys: all.filter((i) => i.kind === "key").length, keysFound: made.filter((i) => i.kind === "key").length };
}

export const assessmentPilotFor = (caseId: string, educatorView: boolean): AssessmentPilot | undefined =>
  ASSESSMENT_PILOT_RELEASE.status === "approved" || educatorView ? assessmentPilots[caseId] : undefined;

/** The case as the pilot presents it: two single-purpose decisions; the history is shown once (in the summary). */
export const pilotCase = (c: PathwayCase, pilot: AssessmentPilot): PathwayCase => ({ ...c, decisions: pilot.decisions, initialFacts: c.initialFacts.filter((f) => f.label !== "History") });

/** Cited-finding value when the learner says no finding influenced the decision. */
export const NO_FINDING = "none";
export type DecisionOutcome = "correct-complete" | "correct-incomplete" | "not-correct";
export type EvidenceUse = "used" | "insufficient" | "not-relevant" | "reviewed";
export interface DecisionReview {
  decisionId: string; mode: CaseMode; outcome: DecisionOutcome; label: string; missed: EssentialFinding[]; reviewed: EssentialFinding[];
  /** Scored separately: was the decision right, and was the evidence reviewed and used? */
  decisionCorrect: boolean; decisionLabel: string; evidence: EvidenceUse; evidenceLabel: string;
  /** The finding the learner said most influenced them (assessment only). */
  cited?: string;
  /** The answer that was scored. */
  optionId?: string;
  /** Dialogue assessment pilot: the three separate scores and the reported detail. */
  dialogue?: DialogueReview;
  /** How many answers were committed for this decision in this attempt; assessment scores the first. */
  attempts: number;
}
export const outcomeLabel: Record<DecisionOutcome, string> = {
  "correct-complete": "Decision correct · assessment complete",
  "correct-incomplete": "Decision correct · assessment incomplete",
  "not-correct": "Decision needs another look",
};
export const evidenceLabels: Record<EvidenceUse, string> = {
  used: "Evidence reviewed and used",
  reviewed: "Essential findings reviewed",
  insufficient: "Insufficient evidence reviewed",
  "not-relevant": "Evidence reviewed, but not linked to the decision",
};
/**
 * The pass rule for one decision. Two things are scored separately:
 *  - the decision: was the chosen answer the defensible one?
 *  - the evidence: were all essential findings opened before committing and, in Assessment mode, was the
 *    finding the learner cited one that supports the decision (any essential finding is defensible)?
 * A correct answer with missing or unused evidence is "Decision correct · assessment incomplete".
 */
export function reviewDecision(pilot: AssessmentPilot, decisionId: string, optionId: string | undefined, sought: string[], mode: CaseMode, cited?: string, attempts = 1): DecisionReview {
  const d = pilot.decisions.find((x) => x.id === decisionId);
  const essential = pilot.essential[decisionId] ?? [];
  const missed = essential.filter((e) => !sought.includes(e.id));
  const reviewed = essential.filter((e) => sought.includes(e.id));
  const decisionCorrect = d?.options.find((o) => o.id === optionId)?.quality === "best";
  const citedRelevant = Boolean(cited && cited !== NO_FINDING && sought.includes(cited) && essential.some((e) => e.id === cited));
  const evidence: EvidenceUse = missed.length ? "insufficient" : mode === "assessment" ? (citedRelevant ? "used" : "not-relevant") : "reviewed";
  const evidenceOk = evidence === "used" || evidence === "reviewed";
  const outcome: DecisionOutcome = !decisionCorrect ? "not-correct" : evidenceOk ? "correct-complete" : "correct-incomplete";
  const noun = pilot.nouns[decisionId] ?? "Decision";
  return { decisionId, mode, outcome, label: outcomeLabel[outcome], missed, reviewed, decisionCorrect, decisionLabel: `${noun} ${decisionCorrect ? "correct" : "not supported by the findings"}`, evidence, evidenceLabel: evidenceLabels[evidence], cited, optionId, attempts };
}
/**
 * Each decision reviewed against the pass rule. Assessment scores the FIRST answer committed in this attempt
 * (later answers come after the feedback has been seen); Coached uses the latest.
 */
export function reviewCase(pilot: AssessmentPilot, progress: CaseProgress, caseId?: string): DecisionReview[] {
  return pilot.decisions.flatMap((d) => {
    const records = progress.decisionRecords.filter((r) => r.decisionId === d.id);
    if (!records.length || !progress.decisions[d.id]) return [];
    const scored = (records[0]!.mode ?? "guided") === "assessment" || records[0]!.dialogue ? records[0]! : records.at(-1)!;
    const base = reviewDecision(pilot, d.id, scored.optionId, scored.sought, scored.mode ?? "guided", scored.cited, records.length);
    if (!scored.dialogue || !caseId) return [base];
    const dialogue = reviewDialogue(caseId, pilot, scored); const outcome = dialogueOutcome(dialogue);
    return [{ ...base, outcome, label: outcomeLabel[outcome], dialogue }];
  });
}
/** The mode can be chosen only before the learner has opened or picked anything in this attempt. */
export const modeLocked = (progress: CaseProgress) => progress.revealed.length > 0 || (progress.coachPicks?.length ?? 0) > 0 || progress.decisionRecords.length > 0 || Boolean(progress.observations);
export const assessmentPassed = (reviews: DecisionReview[], pilot: AssessmentPilot) => reviews.length === pilot.decisions.length && reviews.every((r) => r.outcome === "correct-complete");

// ---- Dialogue assessment (DRAFT pilot): the same dialogue as Coached, with the coach silent ----
/** The neutral answer shown when the coach is silent: her words, or what the check shows. */
export const neutralAnswer = (c: PathwayCase, item: CoachItem) => item.say ?? item.result ?? (item.actionId ? c.actions.find((a) => a.id === item.actionId)?.finding : undefined) ?? "Nothing further to report.";
/** Stages as an assessment shows them: neutral names, no prompt in the intro, and every earlier part still open. */
export function neutralStages(caseId: string, decisionId: string): CoachStage[] {
  const all = coachStages[caseId] ?? [];
  const order = [...new Set(all.map((s) => s.decisionId))];
  return all.filter((s) => order.indexOf(s.decisionId) <= order.indexOf(decisionId)).map((s, i) => ({ ...s, title: `Consultation: part ${i + 1}`, intro: "Ask or check whatever you need. You can come back to this part at any time before you submit." }));
}
export type Bearing = "supports" | "weakens";
/**
 * How a key answer bears on a chosen option (DRAFT — pending clinical review). The key answers support the
 * best option and weaken the others, except where a finding could reasonably be read either way.
 */
const eitherWay: Record<string, Record<string, string[]>> = { complex: { "c4-evidence": ["c:home", "d:home"] } };
export function expectedBearing(caseId: string, pilot: AssessmentPilot, decisionId: string, optionId: string, actionId: string): Bearing | "either" | undefined {
  if (!(pilot.essential[decisionId] ?? []).some((e) => e.id === actionId)) return undefined;
  if (eitherWay[caseId]?.[decisionId]?.includes(`${optionId}:${actionId}`)) return "either";
  return pilot.decisions.find((d) => d.id === decisionId)?.options.find((o) => o.id === optionId)?.quality === "best" ? "supports" : "weakens";
}
export type ReasoningLevel = "shown" | "partly" | "not-shown";
export interface DialogueReview {
  /** Information gathering: key questions asked before submitting. */
  keysAsked: CoachItem[]; keysMissed: CoachItem[];
  classificationCorrect: boolean;
  /** Clinical reasoning: did the learner link a key answer to the choice, in the right direction? */
  reasoning: ReasoningLevel; linked: { item: CoachItem; bearing: Bearing; right: boolean; key: boolean }[];
  /** Reported, never scored. */
  lowerRelevance: CoachItem[]; repeated: CoachItem[]; seconds?: number; confidence?: string; needs?: string;
}
export const reasoningLabel: Record<ReasoningLevel, string> = { shown: "Clinical reasoning shown", partly: "Clinical reasoning partly shown", "not-shown": "Clinical reasoning not shown" };
type DecisionRecord = CaseProgress["decisionRecords"][number];
/**
 * Three separate scores for one submitted decision in the dialogue assessment:
 *  - information gathering: the key questions asked before submitting;
 *  - classification (or action): whether the chosen answer is the defensible one;
 *  - clinical reasoning: whether a key answer was linked to the choice in the right direction.
 * Asking everything earns gathering credit only. Efficiency (lower-relevance and repeated questions) and
 * time are reported for evaluation and never change a score.
 */
export function reviewDialogue(caseId: string, pilot: AssessmentPilot, record: DecisionRecord): DialogueReview {
  const order = [...new Set((coachStages[caseId] ?? []).map((s) => s.decisionId))];
  const bank = (coachStages[caseId] ?? []).filter((s) => order.indexOf(s.decisionId) <= order.indexOf(record.decisionId)).flatMap((s) => s.bank);
  const asked = bank.filter((i) => (record.asked ?? []).includes(i.id));
  const essential = (pilot.essential[record.decisionId] ?? []).map((e) => e.id);
  const keys = essential.map((id) => bank.find((i) => i.kind === "key" && i.actionId === id)).filter((i): i is CoachItem => Boolean(i));
  const keysAsked = keys.filter((k) => asked.includes(k)), keysMissed = keys.filter((k) => !asked.includes(k));
  const linked = (record.reasoning ?? []).flatMap((r) => { const item = asked.find((i) => i.id === r.itemId); if (!item) return []; const want = item.actionId ? expectedBearing(caseId, pilot, record.decisionId, record.optionId, item.actionId) : undefined; return [{ item, bearing: r.bearing, key: Boolean(want), right: want === "either" || want === r.bearing }]; });
  const right = linked.filter((l) => l.key && l.right).length, wrong = linked.filter((l) => !l.right).length;
  const reasoning: ReasoningLevel = right === 0 ? "not-shown" : wrong === 0 ? "shown" : "partly";
  return { keysAsked, keysMissed, classificationCorrect: pilot.decisions.find((d) => d.id === record.decisionId)?.options.find((o) => o.id === record.optionId)?.quality === "best", reasoning, linked, lowerRelevance: asked.filter((i) => i.kind === "distractor"), repeated: bank.filter((i) => (record.repeats ?? []).includes(i.id)), seconds: record.seconds, confidence: record.confidence, needs: record.needs };
}
export const dialogueOutcome = (r: DialogueReview): DecisionOutcome => !r.classificationCorrect ? "not-correct" : r.keysMissed.length === 0 && r.reasoning === "shown" ? "correct-complete" : "correct-incomplete";
