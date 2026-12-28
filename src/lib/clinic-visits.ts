// Clinic-visit content for the hypertension cases beyond case 4 (DRAFT — pending clinical review).
// Each visit follows the case 4 pattern: a record, a staged question bank with the patient's replies, one
// closing assessment, tap-based plan and safety-net choices, and the consultation score configuration.
// Everything here is fictional and written for training. Patient replies have no voice clips yet.
import type { Decision } from "./data";
import type { LabReport, TakeAway, AssessmentPilot, CloseOption, CoachItem, CoachKind, CoachStage, ConsultationCue, PatientRecord, VisitObservations } from "./assessment-pilot";
import { cite, guidelineLink, recLink } from "./guidelines";
import { decisionSources, itemSources } from "./item-sources";
import { citeLine, refs } from "./sources";
/** The opening question in every clinic visit: why the patient has come and what they hope for. */
export const REASON_LABEL = "What were you hoping we could do today?";
export const REASON_WHY = "Useful. Opening with the reason for the visit tells you what the patient expects, before you start on your own agenda.";
const CALGARY = { title: "Marrying content and process in clinical method teaching: the Calgary-Cambridge guides (Acad Med 2003;78:802–9)", source: "Kurtz, Silverman, Benson and Draper", url: "https://doi.org/10.1097/00001888-200308000-00011" };
const BELIEFS = { title: "Addressing patient beliefs and expectations in the consultation (Best Pract Res Clin Rheumatol 2010;24:219–25)", source: "Main, Buchbinder, Porcheret and Foster", url: "https://doi.org/10.1016/j.berh.2009.12.013" };
/** Sources for the opening question: why find out what the patient wants before setting your own agenda. */
export const REASON_REFS = [recLink("ng197", "1.2.7"), recLink("cg138", "1.1.4"), CALGARY];
/** Sources for exploring a worry or expectation the patient has raised. */
export const CONCERN_REFS = [recLink("cg138", "1.2.4"), BELIEFS];
/** Follow-up questions that explore the patient's worries, expectations or understanding, not a clinical finding. */
const CONCERN = /worr|bother|wind(s)? you up|matters most|like to happen|like to understand|like to know|been told|feel about|like to do, now/i;
/** The audited sources for one answer, where the audit set them (see item-sources.ts). */
export const withSources = (caseId: string, scope: string) => (item: CoachItem): CoachItem => {
  const cites = itemSources[`${caseId}|${scope}|${item.id}`];
  return cites ? { ...item, ref: refs(cites) } : item;
};
const withConcernRefs = (item: CoachItem): CoachItem => (!item.ref && item.kind !== "distractor" && CONCERN.test(item.label) ? { ...item, ref: CONCERN_REFS } : item);

export interface ClinicVisit {
  pilot: AssessmentPilot;
  stages: CoachStage[];
  record: PatientRecord;
  observations: VisitObservations;
  cues: ConsultationCue[];
  plan: CloseOption[];
  safetyNet: CloseOption[];
  rubric: { reason?: string; concerns: { full: string[]; partial: string[] }; serious: { full: string[]; partial: string[] }; history: string[] };
  learnMore: { title: string; source: string; url: string }[];
  /** Pilot on case 1: the guideline steps used in this visit and what to find out in your own practice. */
  takeAway?: TakeAway;
  /** The patient comes back for results: a second, shorter visit that completes the story. */
  review?: ReviewVisitData;
  /** A later review, after the prescription (for example three months on). */
  later?: ReviewVisitData;
}

type Extra = { action?: string; say?: string; result?: string; after?: string; ref?: { title: string; source: string; url: string } | { title: string; source: string; url: string }[] };
const q = (id: string, kind: CoachKind, label: string, response: string, x: Extra = {}): CoachItem => ({ id, kind, label, response, ...(x.ref ? { ref: x.ref } : {}), ...(x.action ? { actionId: x.action } : {}), ...(x.say ? { say: x.say } : {}), ...(x.result ? { result: x.result } : {}), ...(x.after ? { after: x.after } : {}) });
const opt = (id: string, text: string, quality: "best" | "acceptable" | "unsafe", feedback: string, source: string, consequence: string) => ({ id, text, quality, feedback, source, consequence });
const plan = (id: string, text: string, quality: CloseOption["quality"], why: string, monitoring = false): CloseOption => ({ id, text, quality, why, ...(monitoring ? { monitoring: true } : {}) });
const NG136 = guidelineLink("ng136");
const BHF_HOME = { title: "How to measure your blood pressure at home", source: "British Heart Foundation", url: "https://www.bhf.org.uk/informationsupport/heart-matters-magazine/medical/tests/blood-pressure-measuring-at-home" };
const positions = (who: "her" | "his") => [
  { id: "couch", text: `Sitting on the couch edge, legs hanging, arm at ${who} side` },
  { id: "chair", text: "In a chair, back supported, feet flat, arm supported at heart level", right: true },
  { id: "standing", text: "Standing, arm held out" },
];
const cuffs = (right: "standard" | "large") => [
  { id: "small", text: "Small adult cuff (arm 17 to 22 cm)" },
  { id: "standard", text: "Standard adult cuff (arm 22 to 32 cm)", ...(right === "standard" ? { right: true } : {}) },
  { id: "large", text: "Large adult cuff (arm 32 to 42 cm)", ...(right === "large" ? { right: true } : {}) },
];
const decision = (id: string, requires: string[], options: Decision["options"]): Decision => ({ id, prompt: "What is your assessment?", context: "Close the consultation with your assessment.", requires, evidence: ["nice-ng136"], options });
const pilotOf = (d: Decision, essential: { id: string; why: string }[], correctLine: string, modelExplanation: string): AssessmentPilot => ({ decisions: [d], essential: { [d.id]: essential }, reflectionPrompt: "Which finding shaped your decision?", nouns: { [d.id]: "Assessment" }, explainPrompt: "What would you do next?", correctLine, modelExplanation });
const stage = (id: string, decisionId: string, title: string, intro: string, bank: CoachItem[]): CoachStage => ({ id, decisionId, title, intro, bank });

// ---------------------------------------------------------------- Case 1: Newly Raised Blood Pressure
/** A one-page document for the record, from the practice or a named service. All fictional. */
const PRACTICE = ["Riverside Medical Practice (fictional)", "2 Example Street, Northfield NF1 0AB"];
const PHARMACY = ["Northfield Pharmacy (fictional)", "5 Example Parade, Northfield NF1 0AC"];
const HOSPITAL = ["Northfield General Hospital (fictional)", "1 Example Road, Northfield NF1 0AA"];
const doc = (id: string, title: string, from: string, department: string, address: string[], date: string, diagnoses: string[], examination: string[], results: string[], recommendations: string[]): PatientRecord["letters"] =>
  [{ id, title, from, department, address, date, to: "The GP, Riverside Medical Practice (fictional)", diagnoses, examination, results, recommendations }];
const F = "foundation-assessment";
const foundation: ClinicVisit = {
  pilot: pilotOf(
    decision(F, ["symptoms", "meds", "confirm"], [
      opt("a", "Raised clinic readings, diagnosis not yet confirmed", "best", "Two clinic readings of 140/90 or more need ambulatory or home monitoring before hypertension is diagnosed. She has no red-flag symptoms and takes nothing that raises blood pressure, so there is time to confirm it properly.", "NICE NG136 · diagnosing hypertension", "You confirm before you treat."),
      opt("b", "Confirmed hypertension", "unsafe", "Clinic readings alone overdiagnose hypertension. Treating without out-of-office confirmation risks lifelong medicine she may not need.", "NICE NG136 · diagnosing hypertension", "She is treated for a diagnosis that was never confirmed."),
      opt("c", "White-coat effect", "acceptable", "It is possible, but you cannot know until ambulatory or home readings are done. Assuming it leaves real hypertension untreated.", "NICE NG136 · diagnosing hypertension", "A real diagnosis may be missed."),
      opt("d", "Severe hypertension needing urgent referral", "acceptable", "Same-day referral is for 180/120 or more with red-flag symptoms or signs. At 154/96 with no symptoms she needs confirmation and baseline tests, not an urgent referral.", "NICE NG136 · referral for same-day specialist review", "An unnecessary urgent referral."),
    ]),
    [
      { id: "symptoms", why: "No headache, visual change, chest pain or breathlessness, so there is no need for same-day assessment." },
      { id: "meds", why: "She takes nothing that raises blood pressure, so there is no easy reversible cause." },
      { id: "confirm", why: "Technique and cuff were right and the clinic reading is 154/96. Clinic readings still need ambulatory monitoring to confirm the diagnosis." },
    ],
    "You correctly held back from a diagnosis until out-of-office readings confirm it.",
    "Two readings in the surgery are not enough to say you have high blood pressure, because many people read higher here. I’d like you to wear a monitor for a day so we know your real numbers, and to have some routine blood and urine tests and a heart tracing. You have no worrying symptoms, so there is no rush to start tablets. If it is confirmed, we will look at your overall risk and decide together, starting with salt and activity.",
  ),
  stages: [
    stage("ask", F, "Ask the patient", "She asks whether she needs tablets. What do you ask?", [
      q("f:work", "distractor", "What do you do for work?", "Background. It does not tell you whether she needs urgent assessment.", { say: "I’m in an office, at a desk most of the day." }),
      q("f:worry", "useful", "What worries you about taking tablets?", "Useful. Her concern will shape the decision you make together.", { say: "My mum was on so many by the end. I’d rather not start if I can help it.", after: "f:symptoms" }),
      q("f:symptoms", "key", "Any headaches, chest pain, breathlessness or problems with your vision?", "This is the key question. No red-flag symptoms, so this is not an emergency, and she has told you what worries her.", { action: "symptoms", say: "No, nothing like that. I feel fine. I’m just worried about being on tablets for life." }),
      q("f:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine, mostly." }),
      q("f:family", "useful", "Has anyone in your family had heart disease or a stroke?", "Useful. A parent’s heart attack before 60 adds to her cardiovascular risk.", { action: "history", say: "My dad had a heart attack at 58." }),
    ]),
    stage("medicines", F, "Check her medicines", "Her record shows no repeat medicines. What do you check?", [
      q("f:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative. It does not explain her blood pressure.", { say: "The one next to the surgery." }),
      q("f:otc", "key", "Do you take anything you buy yourself: painkillers, cold remedies or supplements?", "This is the key question. Anti-inflammatory painkillers and decongestants raise blood pressure; she takes none.", { action: "meds", say: "No, nothing. Not even vitamins." }),
      q("f:liquid", "distractor", "Ask whether she would prefer liquid medicines", "Too soon. No medicine has been decided.", { say: "I can swallow tablets fine." }),
    ]),
    stage("readings", F, "Check her readings", "Clinic BP was 154/96 twice. What do you do?", [
      q("f:repeat", "distractor", "Keep repeating the reading until it falls below 140/90", "Repeating until you like the number is not a valid measurement.", { result: "Fourth reading: 150/94 mmHg." }),
      q("f:confirm", "key", "Check the cuff and technique, then arrange ambulatory monitoring", "This is the key step. NICE: a clinic reading from 140/90 up to 180/120 needs ambulatory monitoring to confirm hypertension, or home monitoring if that is unsuitable.", { action: "confirm", result: "Cuff size and technique are correct. Ambulatory monitoring is booked." }),
      q("f:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("f:arms", "useful", "Measure blood pressure in both arms", "Useful. NICE: measure both arms at first assessment. If they differ by more than 15 mmHg, repeat, then use the higher arm from then on.", { result: "Right arm 154/96, left arm 152/94 mmHg. The difference is small." }),
      q("f:second", "useful", "Take a second reading in this consultation", "Useful. NICE: if the first reading is 140/90 or more, take a second. If that differs a lot, take a third. Record the lower of the last two.", { result: "Second reading 156/98 mmHg. Close to the first, so no third is needed. The lower of the two, 154/96, is recorded." }),
    ]),
    stage("results", F, "Check results and risk", "Before you close, what else do you need?", [
      q("f:cxr", "distractor", "Request a chest X-ray", "Not part of the baseline assessment for hypertension.", { result: "Chest X-ray requested. There is no result today." }),
      q("f:baseline", "key", "Request baseline tests: urine ACR, bloods, lipids and an ECG", "This is the key step. These look for target-organ damage and give you her cardiovascular risk.", { action: "baseline", result: "Requested: urine ACR and dipstick, HbA1c, U&Es and eGFR, lipids and a 12-lead ECG. There are no results today." }),
      q("f:cortisol", "distractor", "Request a 24-hour urine cortisol", "No sign points to a secondary cause here.", { result: "Not requested: she has no features of Cushing’s syndrome." }),
      q("f:lifestyle", "useful", "Tell me about salt, exercise and smoking", "Useful. Salt and inactivity are things she can change.", { action: "lifestyle", say: "I add salt to most things and I don’t exercise much. I’ve never smoked." }),
    ]),
  ],
  record: {
    appointment: { time: "09:40", reason: "New raised blood pressure" },
    problems: ["No long-term conditions recorded"],
    medicines: [],
    medicinesNote: "No repeat medicines.",
    results: [{ when: "Last three years", text: "No blood tests on record" }],
    letters: [{
      id: "health-check", title: "NHS Health Check result",
      from: "A. Sample, Health Check Nurse", department: "Community Health Checks",
      address: ["Northfield Community Health (fictional)", "2 Example Road, Northfield NF1 0AB"],
      date: "Three weeks ago", to: "The GP, Riverside Medical Practice (fictional)",
      diagnoses: ["Raised blood pressure found at an NHS Health Check"],
      examination: ["BP 156/98 mmHg, repeated 154/96", "Weight 74 kg, height 1.65 m (BMI 27)"],
      results: ["Total cholesterol 5.6 mmol/L (non-fasting)"],
      recommendations: ["Please review her blood pressure in the practice.", "Lifestyle advice given at the check."],
    }],
    observations: [{ when: "Two weeks ago", text: "Clinic BP 154/96 mmHg" }],
  },
  observations: {
    bp: { systolic: 154, diastolic: 96, heartRate: 74, shapesDecision: true, recorded: "Reading taken by the healthcare assistant today: 154/96 mmHg, seated.", arm: "Her upper arm measures 29 cm round.", positions: positions("her"), cuffs: cuffs("standard") },
    body: { weightKg: 74, heightM: 1.65 },
  },
  cues: [{ id: "worry", raisedBy: "f:symptoms", followUp: "f:worry", missed: "The patient said she was worried about being on tablets for life. You moved on without exploring it.", practise: "Ask what worries her about tablets and what she would want to try first." }],
  plan: [
    plan("six-months", "Recheck in the clinic in six months", "weak", "Too slow, and another clinic reading still cannot confirm the diagnosis."),
    plan("abpm", "Arrange ambulatory monitoring (or home readings if unsuitable)", "right", "Out-of-office readings confirm or rule out hypertension.", true),
    plan("amlodipine", "Start amlodipine today", "unsafe", "The diagnosis is not confirmed. She may be treated for life without needing it."),
    plan("baseline", "Request baseline tests and an ECG", "right", "They look for target-organ damage and give her cardiovascular risk.", true),
    plan("lifestyle", "Agree salt and activity goals", "right", "She adds salt to most meals and is inactive; both are worth changing whatever the result."),
    plan("ramipril", "Start ramipril today", "unsafe", "The diagnosis is not confirmed, and no baseline kidney function has been checked."),
    plan("qrisk", "Estimate her cardiovascular risk once the results are back", "right", "For stage 1 hypertension under 60, the offer of treatment depends on her 10-year risk."),
    plan("refer", "Refer to the hospital hypertension clinic", "weak", "Nothing here needs specialist assessment; confirmation and baseline tests are done in primary care."),
  ],
  safetyNet: [
    plan("vague", "Come back if you are worried", "weak", "Not specific: she does not know what to look for or what to do."),
    plan("redflags", "Severe headache, vision changes or chest pain: seek urgent help", "right", "These would suggest something more serious than a raised reading."),
    plan("high", "A reading of 180/120 or more: contact us the same day", "right", "A reading that high needs same-day assessment."),
    plan("none", "No advice needed today", "unsafe", "She is leaving with an unconfirmed diagnosis and tests pending; she needs to know what happens next."),
    plan("results", "If you have not heard about your results in four weeks: contact us", "right", "It closes the loop on the monitoring and the tests."),
  ],
  rubric: { concerns: { full: ["f:worry"], partial: ["f:symptoms"] }, serious: { full: ["f:symptoms"], partial: [] }, history: ["f:otc", "f:family", "f:lifestyle"] },
  learnMore: [NG136, BHF_HOME],
  takeAway: {
    title: "Raised reading in clinic: what to do",
    points: [
      "Measure both arms. If they differ by more than 15 mmHg, use the higher arm from then on.",
      "140/90 or more: take a second reading, and a third if they differ a lot. Record the lower of the last two.",
      "From 140/90 up to 180/120: offer ambulatory monitoring to confirm, or home monitoring if unsuitable.",
      "While waiting: test for target-organ damage, estimate cardiovascular risk and give lifestyle advice.",
    ],
    source: NG136,
    practice: [
      { id: "abpm", ask: "How is ambulatory monitoring booked in your practice, and how long is the wait?" },
      { id: "home", ask: "Does your practice lend validated home monitors, and who shows patients how to use them?" },
      { id: "senior", ask: "Who do you ask the same day if a reading is 180/120 or more?" },
    ],
  },
};

// ---------------------------------------------------------------- Case 2: Good at Home, High in Clinic
const I = "intermediate-assessment";
const intermediate: ClinicVisit = {
  pilot: pilotOf(
    decision(I, ["home", "technique", "meds"], [
      opt("a", "Controlled at home: white-coat effect", "best", "A valid seven-day home average of 128/80 is below the 135/85 home target. He takes ramipril reliably and measures properly, so the higher clinic reading is a white-coat effect.", "NICE NG136 · monitoring treatment", "You avoid overtreating him."),
      opt("b", "Uncontrolled hypertension", "unsafe", "The clinic reading is above target, but his valid home average is controlled. Increasing treatment on the clinic number risks dizziness and falls.", "NICE NG136 · monitoring treatment", "He is overtreated."),
      opt("c", "Uncertain: needs ambulatory monitoring first", "acceptable", "Ambulatory monitoring is reasonable when a home diary cannot be trusted. Here the device, cuff and technique are sound, so the diary already answers the question.", "NICE NG136 · monitoring treatment", "An unnecessary test delays reassurance."),
      opt("d", "Normal blood pressure: treatment can stop", "unsafe", "His home readings are controlled because he is taking ramipril. Stopping it would let his blood pressure rise again.", "NICE NG136 · monitoring treatment", "His blood pressure rises once treatment stops."),
    ]),
    [
      { id: "home", why: "Seven days of paired readings average 128/80, which is below the home target of 135/85." },
      { id: "technique", why: "A validated monitor, the right cuff and good technique mean the diary can be trusted." },
      { id: "meds", why: "He takes ramipril every day and nothing that interferes, so the diary shows his treated blood pressure." },
    ],
    "You correctly recognised controlled blood pressure with a white-coat effect.",
    "Your readings at home are the ones that count, and they are well within target: 128 over 80 on average. The readings here run higher because being in the surgery puts your pressure up, which is very common. Your kidney tests are steady and you have no side effects, so I would keep the ramipril exactly as it is. Carry on with a week of home readings before each review, and get in touch if your home average creeps up to 135 over 85.",
  ),
  stages: [
    stage("ask", I, "Ask the patient", "He says the numbers are always higher here. What do you ask?", [
      q("i:when", "distractor", "When were you first told you had high blood pressure?", "Background only.", { say: "About five years ago now." }),
      q("i:nerves", "useful", "What is it about coming here that winds you up?", "Useful. His anxiety explains the clinic readings and tells you what reassurance he needs.", { action: "lifestyle", say: "My dad had a stroke not long after a check-up. I can’t help thinking about it.", after: "i:home" }),
      q("i:home", "key", "Can I see your home readings?", "This is the key question. A valid home average below 135/85 means his blood pressure is controlled.", { action: "home", say: "Here you go. Morning and evening for a week. I get wound up coming in here, to be honest.", result: "Seven days of paired morning and evening readings. Leaving out day one, the average is 128/80 mmHg." }),
      q("i:breakfast", "distractor", "What did you have for breakfast?", "It does not explain a clinic reading.", { say: "Toast and a tea, same as always." }),
      q("i:symptoms", "useful", "Any dizziness, cough or falls since starting ramipril?", "Useful. No adverse effects, so there is no reason to change his treatment.", { action: "symptoms", say: "No, none of that. I feel well." }),
    ]),
    stage("medicines", I, "Check his medicines", "He is prescribed ramipril 2.5 mg. What do you check?", [
      q("i:brand", "distractor", "Ask whether he wants a different brand", "Brand is not the question.", { say: "I’m not fussed which make it is." }),
      q("i:adherence", "key", "How many ramipril doses have you missed in the past week? Anything you buy yourself?", "This is the key question. Asking about missed doses in a set period, without blame, gets an honest answer. He misses none and nothing interferes, so the home readings show his treated blood pressure.", { action: "meds", say: "Every morning without fail. I don’t take anything else." }),
      q("i:higher", "distractor", "Ask whether he would take a higher dose", "Too soon. You do not yet know that his blood pressure is uncontrolled.", { say: "If you think I need it. But I feel fine on this." }),
    ]),
    stage("readings", I, "Check his readings", "Clinic BP is 152/94. What do you look at?", [
      q("i:repeat", "distractor", "Repeat the clinic reading until it settles", "Repeating until the number falls is not a valid measurement.", { result: "Third clinic reading: 150/92 mmHg." }),
      q("i:technique", "key", "Check his monitor, cuff and how he measures at home", "This is the key check. Good technique means the home diary can be trusted.", { action: "technique", result: "Validated upper-arm monitor with the correct cuff. He rests seated for five minutes and takes two readings a minute apart." }),
      q("i:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("i:standing", "useful", "Measure his blood pressure standing", "Useful. There is no postural drop.", { result: "Seated 152/94, standing 150/92 mmHg. He is not dizzy." }),
    ]),
    stage("results", I, "Check results and history", "Before you close, what else do you need to see?", [
      q("i:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("i:bloods", "key", "Check kidney function and electrolytes", "This is the key check. Stable results on an ACE inhibitor mean no change is needed.", { action: "bloods", result: "eGFR 78, potassium 4.4, sodium 139 mmol/L. Unchanged from baseline." }),
      q("i:echo", "distractor", "Request an echocardiogram", "Not indicated.", { result: "Not requested: he has no symptoms or signs of heart failure." }),
      q("i:history", "useful", "Review his diagnoses and which target applies", "Useful. It confirms the home target that applies to him.", { action: "history", result: "Hypertension only. No CKD, diabetes or cardiovascular disease. Home target below 135/85 mmHg." }),
    ]),
  ],
  record: {
    appointment: { time: "10:00", reason: "Blood pressure review" },
    problems: ["Hypertension"],
    medicines: [{ name: "Ramipril 2.5 mg capsules", directions: "One daily" }],
    medicinesNote: "Prescribed items only.",
    results: [{ when: "Twelve months ago", text: "eGFR 79, potassium 4.3 mmol/L" }],
    letters: doc("pharmacy", "Pharmacy blood pressure check", "C. Sample, Pharmacist", "Blood pressure check service", PHARMACY, "Three weeks ago", ["Hypertension, on treatment"], ["Seated reading taken in the consultation room after five minutes’ rest"], ["Pharmacy reading 154/92 mmHg"], ["Asked to take home readings for a week and bring them to his review."]),
    observations: [{ when: "Six months ago", text: "Clinic BP 150/92 mmHg" }],
  },
  observations: {
    bp: { systolic: 152, diastolic: 94, heartRate: 70, recorded: "Reading taken by the healthcare assistant today: 152/94 mmHg, seated.", arm: "His upper arm measures 31 cm round.", positions: positions("his"), cuffs: cuffs("standard") },
    body: { weightKg: 84, heightM: 1.76 },
  },
  cues: [{ id: "nerves", raisedBy: "i:home", followUp: "i:nerves", missed: "The patient said coming to the surgery winds him up. You moved on without exploring it.", practise: "Ask what worries him about appointments and what would reassure him." }],
  plan: [
    plan("next-week", "Recheck in the clinic next week", "weak", "Another clinic reading will be raised again and tells you nothing new."),
    plan("continue", "Continue ramipril at the same dose", "right", "His blood pressure is controlled on it, with no side effects."),
    plan("double", "Double the ramipril", "unsafe", "His home blood pressure is already controlled; more treatment risks dizziness and falls."),
    plan("diary", "Keep a week of home readings before each review", "right", "Home readings are how his blood pressure should be followed.", true),
    plan("stop", "Stop the ramipril", "unsafe", "His readings are controlled because of the ramipril."),
    plan("record", "Record the home average and the target of below 135/85", "right", "The next clinician needs to see why the clinic reading was not acted on."),
    plan("annual", "Review with kidney bloods in 12 months", "right", "Annual review with U&Es is routine on an ACE inhibitor.", true),
    plan("abpm", "Arrange ambulatory monitoring anyway", "weak", "His home diary is valid, so it would add little."),
  ],
  safetyNet: [
    plan("vague", "Come back if you are worried", "weak", "Not specific: he does not know what to look for or what to do."),
    plan("average", "Home average 135/85 or above over a week: book a review", "right", "That is the point at which his treatment should be looked at again."),
    plan("dizzy", "Dizzy or light-headed on standing: contact us", "right", "It could mean his blood pressure is running too low."),
    plan("none", "No advice needed today", "unsafe", "He is monitoring at home; he needs to know which readings matter."),
    plan("lips", "Swelling of the lips or tongue: seek urgent help", "right", "Angioedema is a rare but serious effect of ACE inhibitors."),
  ],
  rubric: { concerns: { full: ["i:nerves"], partial: ["i:home"] }, serious: { full: ["i:symptoms"], partial: ["i:standing"] }, history: ["i:adherence", "i:symptoms", "i:history"] },
  learnMore: [NG136, BHF_HOME],
};

// ---------------------------------------------------------------- Case 3: Dizzy When Standing
const A = "advanced-assessment";
const advanced: ClinicVisit = {
  pilot: pilotOf(
    decision(A, ["symptoms", "meds", "standing"], [
      opt("a", "Symptomatic postural hypotension", "best", "Her blood pressure falls from 138/78 seated to 106/64 standing, with dizziness. It began after her diuretic was changed, so her treatment needs reducing, guided by the standing reading.", "NICE NG136 · postural hypotension", "You act on the standing blood pressure."),
      opt("b", "Blood pressure too high: needs more treatment", "unsafe", "At 82 her seated reading is within target. Her standing reading is low and she is falling; more treatment would make that worse.", "NICE NG136 · postural hypotension", "More dizziness and another fall."),
      opt("c", "Well controlled: no change needed", "unsafe", "The seated reading looks fine, but she drops 32 mmHg on standing with symptoms and has already fallen. Leaving her treatment unchanged leaves the cause in place.", "NICE NG136 · postural hypotension", "She falls again."),
      opt("d", "Possible postural drop: repeat the readings another day", "acceptable", "Repeating can be reasonable when a drop is borderline. Here the drop is large, she has symptoms and she has fallen, so it should be acted on today.", "NICE NG136 · postural hypotension", "The risk continues while you wait."),
    ]),
    [
      { id: "symptoms", why: "Three weeks of dizziness on rising, holding on to furniture, points to a fall in blood pressure when she stands." },
      { id: "meds", why: "The dizziness began after her indapamide was changed, which makes the diuretic the likely cause." },
      { id: "standing", why: "A fall of 32 mmHg systolic with dizziness confirms postural hypotension." },
    ],
    "You correctly recognised symptomatic postural hypotension.",
    "When you stand up your blood pressure drops quite a lot, from 138 to about 106, and that is why the room swims. It started after your water tablet was changed, and your blood tests show that tablet is now doing more harm than good. So rather than adding anything, I would like to cut that tablet back, repeat your blood test and standing blood pressure next week, and arrange some help to keep you steady on your feet. Until then, get up slowly and please keep drinking through the day.",
  ),
  stages: [
    stage("ask", A, "Ask the patient", "She says getting up is harder lately. What do you ask?", [
      q("a:how-long", "distractor", "How long have you been on blood pressure tablets?", "Background only.", { say: "Oh, twenty years or more." }),
      q("a:falls", "useful", "Have you fallen, or nearly fallen?", "Useful. A fall and two near-falls, living alone, make this urgent to put right.", { action: "falls", say: "I went over once in the kitchen, and I’ve had a couple of near misses. I didn’t hit my head.", after: "a:symptoms" }),
      q("a:symptoms", "key", "What happens when you stand up?", "This is the key question. Dizziness on rising for three weeks points to a drop in blood pressure when she stands.", { action: "symptoms", say: "The room swims for a moment. I have to hold on to the furniture. It’s been about three weeks." }),
      q("a:appetite", "distractor", "How is your appetite?", "Not what decides today’s question.", { say: "Not bad. I eat small meals." }),
      q("a:fluids", "useful", "How much do you drink in a day?", "Useful. Low fluid intake with a diuretic makes a postural drop more likely.", { action: "lifestyle", say: "Not a lot. I cut down so I’m not up and down to the toilet." }),
    ]),
    stage("medicines", A, "Check her medicines", "She is prescribed three blood pressure medicines. What do you check?", [
      q("a:swallow", "distractor", "Ask whether the tablets are hard to swallow", "Not the problem here.", { say: "No, they go down fine." }),
      q("a:meds", "key", "Go through each medicine, when she takes it and any recent changes", "This is the key check. The dizziness began after her indapamide was changed.", { action: "meds", result: "All three with breakfast. Her indapamide was changed five weeks ago. She buys no painkillers." }),
      q("a:fourth", "distractor", "Ask whether she would take another tablet", "Adding treatment is the opposite of what she needs.", { say: "I’d rather not, dear. I’ve enough to remember." }),
    ]),
    stage("readings", A, "Check her readings", "Seated BP is 138/78. What do you measure?", [
      q("a:seated", "distractor", "Repeat the seated reading", "It tells you nothing new. The question is what happens when she stands.", { result: "Seated 136/78 mmHg." }),
      q("a:standing", "key", "Measure her blood pressure standing, at one and three minutes", "This is the key check. A fall of 32 mmHg with symptoms is postural hypotension.", { action: "standing", result: "Seated 138/78. Standing 106/64 at one minute and 110/66 at three minutes. She feels dizzy." }),
      q("a:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("a:pulse", "useful", "Check her pulse", "Useful. A regular pulse makes an arrhythmia less likely as the cause.", { result: "Pulse 76, regular." }),
    ]),
    stage("results", A, "Check results", "Before you close, what else do you need to see?", [
      q("a:lipids", "distractor", "Check her cholesterol", "It will not change today’s plan.", { result: "Lipids requested. There is no result today." }),
      q("a:bloods", "key", "Check kidney function, sodium and potassium", "This is the key check. Falling kidney function with low sodium and potassium points to the diuretic.", { action: "bloods", result: "eGFR 46 (was 58), sodium 131, potassium 3.4 mmol/L." }),
      q("a:ct", "distractor", "Request a CT head", "Nothing calls for it.", { result: "Not requested: no head injury, blackout or new neurological signs." }),
    ]),
  ],
  record: {
    appointment: { time: "11:10", reason: "Medication review" },
    problems: ["Hypertension"],
    medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }, { name: "Amlodipine 5 mg tablets", directions: "One daily" }, { name: "Indapamide 2.5 mg tablets", directions: "One each morning" }],
    medicinesNote: "Prescribed items only.",
    results: [{ when: "Four months ago", text: "eGFR 58, sodium 136, potassium 4.0 mmol/L" }, { when: "Since then", text: "No blood tests on record" }],
    letters: doc("review", "Annual review summary", "D. Sample, Practice Nurse", "Long-term conditions clinic", PRACTICE, "Four months ago", ["Hypertension, on three medicines"], ["Seated blood pressure only; standing blood pressure not recorded"], ["Seated 148/82 mmHg", "Blood tests taken at this visit"], ["Routine review with the prescriber in four months."]),
    observations: [{ when: "Four months ago", text: "Seated BP 148/82 mmHg" }],
  },
  observations: {
    bp: { systolic: 138, diastolic: 78, heartRate: 76, recorded: "Reading taken by the healthcare assistant today: 138/78 mmHg, seated.", arm: "Her upper arm measures 26 cm round.", positions: positions("her"), cuffs: cuffs("standard") },
    body: { weightKg: 58, heightM: 1.57 },
  },
  cues: [{ id: "falls", raisedBy: "a:symptoms", followUp: "a:falls", missed: "The patient said she has to hold on to the furniture. You moved on without asking about falls.", practise: "Ask about falls, near-falls, injuries and who is at home with her." }],
  plan: [
    plan("three-months", "Review again in three months", "weak", "Too slow: she is dizzy now and has already fallen."),
    plan("diuretic", "Reduce or stop the indapamide", "right", "It is the likely cause of the drop, the low sodium and the falling kidney function."),
    plan("add", "Add another blood pressure medicine", "unsafe", "Her standing blood pressure is already low; more treatment risks another fall."),
    plan("bloods", "Repeat U&Es within a week", "right", "Sodium, potassium and kidney function need rechecking after the change.", true),
    plan("standing", "Recheck standing blood pressure within a week", "right", "It shows whether the change has worked.", true),
    plan("stop-all", "Stop all her blood pressure medicines", "unsafe", "Stopping everything at once risks a rebound rise; reduce one medicine and review."),
    plan("falls", "Arrange a falls assessment", "right", "She has fallen, has had near-falls and lives alone."),
    plan("drink-less", "Advise her to drink less in the evening", "weak", "She is already drinking too little, which makes the drop worse."),
  ],
  safetyNet: [
    plan("vague", "Come back if you are worried", "weak", "Not specific: she does not know what to look for or what to do."),
    plan("fall", "A fall, a blackout or a head injury: call 999 or 111", "right", "She lives alone and is at risk of another fall."),
    plan("sick", "Vomiting, diarrhoea or not drinking: call us before taking your tablets", "right", "Dehydration on an ACE inhibitor and diuretic risks acute kidney injury."),
    plan("none", "No advice needed today", "unsafe", "Her treatment is changing and she is at risk of falling; she needs to know when to seek help."),
    plan("worse", "Dizziness getting worse: contact us the same day", "right", "It would mean the change has not been enough."),
  ],
  rubric: { concerns: { full: ["a:fluids"], partial: ["a:falls"] }, serious: { full: ["a:falls"], partial: ["a:symptoms"] }, history: ["a:meds", "a:fluids", "a:symptoms"] },
  learnMore: [NG136, { title: "Low blood pressure (hypotension)", source: "NHS", url: "https://www.nhs.uk/conditions/low-blood-pressure-hypotension/" }],
};


// ---------------------------------------------------------------- Shared pieces for the later cases
const DX = "NICE NG136 · diagnosing hypertension", TX = "NICE NG136 · treating and monitoring hypertension";
const abpmLetter = (average: string, who: "her" | "him"): PatientRecord["letters"] => [{
  id: "abpm", title: "Ambulatory blood pressure report",
  from: "B. Sample, Cardiac Physiologist", department: "Cardiac Physiology",
  address: ["Northfield General Hospital (fictional)", "1 Example Road, Northfield NF1 0AA"],
  date: "Two weeks ago", to: "The GP, Riverside Medical Practice (fictional)",
  diagnoses: ["Ambulatory blood pressure monitoring requested by the practice"],
  examination: [`Monitor fitted to ${who} for 24 hours; enough valid readings for a report`],
  results: [`Daytime average ${average} mmHg`],
  recommendations: ["Report returned to the practice for clinical review."],
}];
const net = {
  vague: plan("vague", "Come back if you are worried", "weak", "Not specific: the patient does not know what to look for or what to do."),
  none: plan("none", "No advice needed today", "unsafe", "The plan is changing; the patient needs to know when to seek help."),
  redflags: plan("redflags", "Severe headache, vision changes or chest pain: seek urgent help", "right", "These would suggest something more serious than a raised reading."),
  sick: plan("sick", "Vomiting, diarrhoea or not drinking: call us before taking your tablets", "right", "Dehydration on an ACE inhibitor risks acute kidney injury."),
  lips: plan("lips", "Swelling of the lips or tongue: seek urgent help", "right", "Angioedema is a rare but serious effect of ACE inhibitors."),
};

// ---------------------------------------------------------------- Case 5: First Prescription, Shared Decision
const P = "first-prescription-assessment";
const firstPrescription: ClinicVisit = {
  pilot: pilotOf(
    decision(P, ["symptoms", "home", "bloods"], [
      opt("a", "Stage 2 hypertension: offer treatment now", "best", "A clinic reading of 160/100 or more with a daytime ambulatory average of 150/95 or more is stage 2, and drug treatment is offered whatever the cardiovascular risk. She has no red-flag symptoms and normal baseline tests, so this is a planned shared decision.", DX, "You offer treatment alongside lifestyle advice."),
      opt("b", "Stage 1 hypertension: lifestyle advice only", "unsafe", "Her ambulatory average of 156/96 is above the stage 2 threshold of 150/95. Lifestyle advice alone leaves stage 2 hypertension untreated.", DX, "Stage 2 hypertension is left untreated."),
      opt("c", "Stage 2, but repeat the monitoring first", "acceptable", "The ambulatory result is already valid and clearly in the stage 2 range. Repeating it only delays a decision she is ready to make.", DX, "Treatment is delayed for no gain."),
      opt("d", "Severe hypertension: same-day referral", "acceptable", "Same-day referral is for 180/120 or more with red-flag symptoms or signs. She has neither, so this is managed in primary care.", "NICE NG136 · referral for same-day specialist review", "An unnecessary urgent referral."),
    ]),
    [
      { id: "symptoms", why: "No headache, visual change, chest pain or breathlessness, so nothing needs same-day assessment." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is above 150/95, which makes this stage 2." },
      { id: "bloods", why: "Normal kidney function, urine and ECG show no target-organ damage and no barrier to starting treatment." },
    ],
    "You correctly identified stage 2 hypertension that needs the offer of treatment.",
    "Your monitor shows your blood pressure averages 156 over 96 through the day, which is high enough that treatment is recommended as well as changes to salt and alcohol. Your kidneys, heart tracing and other tests are all normal, which is good news. For you the best first choice is usually a tablet called amlodipine, once a day. It can cause ankle swelling in some people; if it does, tell us and we will change it. We will check your blood pressure again in four weeks.",
  ),
  stages: [
    stage("ask", P, "Ask the patient", "She asks what her options are. What do you ask?", [
      q("p:work", "distractor", "What do you do for work?", "Background. It does not change today’s decision.", { say: "I work in a school office." }),
      q("p:worry", "useful", "What worries you about side effects?", "Useful. Her worries and her wish for one tablet a day shape the choice you make together.", { action: "adherence", say: "I’ve heard they make your ankles swell. And I’d want just one tablet a day if I can.", after: "p:symptoms" }),
      q("p:symptoms", "key", "Any headaches, vision changes, chest pain or breathlessness?", "This is the key question. No red-flag symptoms, so this is a planned decision, and she has told you what worries her.", { action: "symptoms", say: "No, none. I feel well. I’m more worried about side effects and being on tablets for life." }),
      q("p:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine, thank you." }),
      q("p:origin", "useful", "How would you describe your family origin?", "Useful. Black African or African-Caribbean family origin points to a calcium channel blocker as step one. Record it in her own words.", { action: "family-origin", say: "My dad was Black African and my mum is White British." }),
      q("p:lifestyle", "useful", "Tell me about salt, exercise, alcohol and smoking", "Useful. Salt and alcohol are things she can change alongside treatment.", { action: "lifestyle", say: "I add salt at the table and I walk at weekends. About ten units a week, and I’ve never smoked." }),
    ]),
    stage("medicines", P, "Check her medicines", "Her record shows no repeat medicines. What do you check?", [
      q("p:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative. It does not affect the choice.", { say: "The one on the high street." }),
      q("p:meds", "key", "Do you take any medicines, or anything you buy yourself?", "This is the key question. Nothing she takes raises blood pressure or would interact with treatment.", { action: "meds", say: "Nothing at all. No painkillers, no supplements." }),
      q("p:allergy", "useful", "Any allergies or reactions to medicines?", "Useful. Allergies are checked before any first prescription.", { action: "allergy", say: "None that I know of." }),
      q("p:liquid", "distractor", "Ask whether she would prefer a liquid", "Not relevant to which medicine suits her.", { say: "Tablets are fine." }),
      q("p:formulary", "useful", "Check the local formulary for first-line choices", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: amlodipine is listed as a first-line calcium channel blocker. Check your own ICB formulary." }),
    ]),
    stage("readings", P, "Check her readings", "Clinic BP was 164/100. What do you look at?", [
      q("p:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("p:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("p:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("p:exam", "useful", "Examine her: pulse, standing blood pressure and fundi", "Useful. No postural drop and normal fundi.", { action: "examination", result: "Pulse regular. Standing 158/98 mmHg at one minute. Fundi normal." }),
    ]),
    stage("results", P, "Check results and history", "Before you close, what else do you need to see?", [
      q("p:cxr", "distractor", "Request a chest X-ray", "Not part of the assessment for hypertension.", { result: "Chest X-ray requested. There is no result today." }),
      q("p:bloods", "key", "Check kidney function, electrolytes, urine and ECG", "This is the key check. Normal results mean no target-organ damage and no barrier to starting treatment.", { action: "bloods", result: "eGFR 82, potassium 4.2, sodium 140 mmol/L. Urine ACR 1.2 mg/mmol. HbA1c 38. ECG normal. QRISK3 16%." }),
      q("p:ultrasound", "distractor", "Request a renal ultrasound", "Nothing calls for it.", { result: "Not requested: kidney function and urine are normal." }),
      q("p:history", "useful", "Review her other conditions", "Useful. No diabetes, kidney or cardiovascular disease to change the choice.", { action: "history", result: "No diabetes, kidney disease or cardiovascular disease." }),
    ]),
  ],
  record: {
    appointment: { time: "09:20", reason: "New hypertension: treatment discussion" },
    problems: ["Hypertension (new)"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "Two weeks ago", text: "Baseline bloods, urine ACR and ECG reported" }],
    letters: abpmLetter("156/96", "her"),
    observations: [{ when: "Three weeks ago", text: "Clinic BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 78, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "Her upper arm measures 30 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 70, heightM: 1.63 } },
  cues: [{ id: "worry", raisedBy: "p:symptoms", followUp: "p:worry", missed: "The patient said she was worried about side effects and tablets for life. You moved on without exploring it.", practise: "Ask what she has heard about side effects and what would make treatment acceptable to her." }],
  plan: [
    plan("lifestyle-only", "Lifestyle advice alone, review in three months", "weak", "Stage 2 hypertension needs the offer of drug treatment as well."),
    plan("ccb", "Offer a calcium channel blocker as step one", "right", "At 58, and with Black African family origin, a calcium channel blocker is the step-one choice."),
    plan("no-discussion", "Start treatment without discussing the options", "unsafe", "She has said she is worried; a prescription she has not agreed to is unlikely to be taken."),
    plan("lifestyle", "Agree salt and alcohol goals", "right", "Both are changes she can make alongside treatment."),
    plan("review", "Review blood pressure and side effects in four weeks", "right", "A first prescription is reviewed at about four weeks.", true),
    plan("no-review", "Put the medicine on repeat with no review", "unsafe", "Nobody would check that it works or that she tolerates it."),
    plan("home", "Ask her to keep home readings before the review", "right", "Home readings show whether treatment is working.", true),
    plan("refer", "Refer to the hospital hypertension clinic", "weak", "Nothing here needs specialist assessment."),
  ],
  safetyNet: [net.vague, plan("oedema", "Ankle swelling, flushing or headaches: tell us, there are alternatives", "right", "These are the common side effects of a calcium channel blocker."), net.redflags, net.none, plan("dizzy", "Dizzy or faint: contact us", "right", "It could mean her blood pressure is running too low.")],
  rubric: { concerns: { full: ["p:worry"], partial: ["p:symptoms"] }, serious: { full: ["p:symptoms"], partial: ["p:exam"] }, history: ["p:meds", "p:allergy", "p:origin"] },
  learnMore: [NG136, BHF_HOME],
};

// ---------------------------------------------------------------- Case 6: Hypertension Before 40
const Y = "young-adult-assessment";
const youngAdult: ClinicVisit = {
  pilot: pilotOf(
    decision(Y, ["history", "home", "bloods"], [
      opt("a", "Hypertension under 40: possible secondary cause", "best", "Hypertension is confirmed on ambulatory monitoring at 32, and his potassium is low before any treatment with nothing he takes to explain it. That combination needs specialist assessment for a secondary cause.", "NICE NG136 · specialist investigations", "You look for a cause before settling on lifelong treatment."),
      opt("b", "Essential hypertension: treat in primary care", "unsafe", "At 32 with an unexplained low potassium, assuming essential hypertension risks missing a treatable cause such as primary aldosteronism.", "NICE NG136 · specialist investigations", "A treatable cause is missed."),
      opt("c", "Stage 1 hypertension: repeat the bloods first", "acceptable", "Repeating the potassium is sensible, but at under 40 NICE advises considering specialist assessment, and the low potassium makes it clear. Do both; do not wait for one before the other.", "NICE NG136 · specialist investigations", "The referral is delayed."),
      opt("d", "Anxiety-related readings: reassure", "unsafe", "Ambulatory monitoring has confirmed sustained hypertension, so this is not an effect of anxiety in the surgery.", DX, "Confirmed hypertension is dismissed."),
    ]),
    [
      { id: "history", why: "He takes nothing that raises blood pressure or lowers potassium, so there is no simple explanation." },
      { id: "home", why: "A daytime ambulatory average of 148/94 confirms hypertension; it is not a clinic effect." },
      { id: "bloods", why: "A potassium of 3.2 before any treatment raises suspicion of a secondary cause such as primary aldosteronism." },
    ],
    "You correctly kept a secondary cause in mind instead of assuming essential hypertension.",
    "Your monitor confirms your blood pressure is raised. At 32 that is unusual enough that we look for a reason, and your blood test showed a low potassium, which can point to a hormone cause that is treatable. So I would like a specialist to assess you before we settle on long-term tablets. I’ll repeat the blood test, agree with them what to do about your blood pressure in the meantime, and ask you to keep home readings. If you get muscle weakness, cramps or palpitations, contact us the same day.",
  ),
  stages: [
    stage("ask", Y, "Ask the patient", "He asks whether 32 is young for tablets. What do you ask?", [
      q("y:job", "distractor", "What do you do for work?", "Background. It does not explain his blood pressure.", { say: "I’m a software developer." }),
      q("y:worry", "useful", "What worries you most about this?", "Useful. He needs an explanation of why his age matters, not only a plan.", { action: "adherence", say: "That something’s wrong with me. Nobody my age has this. Why me?", after: "y:symptoms" }),
      q("y:symptoms", "key", "Any headaches, palpitations, sweating, muscle weakness or heavy snoring?", "This is the key question. No features of a phaeochromocytoma, low potassium or sleep apnoea, and he has told you he is anxious.", { action: "symptoms", say: "No, none of those. I’m just anxious about having this at my age." }),
      q("y:coffee", "distractor", "How much coffee do you drink?", "It will not explain a sustained ambulatory average.", { say: "Two cups in the morning." }),
      q("y:lifestyle", "useful", "Tell me about exercise, alcohol, salt and smoking", "Useful. His lifestyle does not explain it either.", { action: "lifestyle", say: "Gym three times a week. I hardly drink, I don’t smoke and I don’t add salt." }),
    ]),
    stage("medicines", Y, "Check what he takes", "His record shows no repeat medicines. What do you check?", [
      q("y:pharmacy", "distractor", "Ask which pharmacy he uses", "Administrative. It does not explain his blood pressure.", { say: "Whichever is nearest work." }),
      q("y:substances", "key", "Do you take decongestants, steroids, liquorice, supplements or recreational drugs?", "This is the key question. Nothing he takes raises blood pressure or lowers potassium. His father’s hypertension began in his forties.", { action: "history", say: "No, none of those. My dad got high blood pressure in his forties, though." }),
      q("y:meds", "useful", "Any prescribed medicines, or painkillers you buy?", "Useful. No anti-inflammatory painkillers.", { action: "meds", say: "Nothing. I don’t take anything." }),
      q("y:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before any prescription.", { action: "allergy", say: "No allergies." }),
      q("y:once", "distractor", "Ask whether he would prefer a once-daily tablet", "Too soon. The cause comes before the treatment.", { say: "I’d rather not take anything if I don’t have to." }),
      q("y:pathway", "useful", "Check the local pathway for hypertension under 40", "Useful. It tells you where to refer.", { action: "formulary", result: "Illustrative local pathway: adults under 40 with hypertension are referred for specialist assessment. Check your own ICB pathway." }),
    ]),
    stage("readings", Y, "Check his readings", "Clinic BP was 158/98. What do you look at?", [
      q("y:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 154/96 mmHg." }),
      q("y:abpm", "key", "Review his ambulatory monitoring result", "This is the key check. With a clinic reading of 140/90 or more, a daytime average of 135/85 or more confirms hypertension.", { action: "home", result: "Daytime ambulatory average 148/94 mmHg." }),
      q("y:exercise", "distractor", "Measure his blood pressure after exercise", "Not how hypertension is assessed.", { result: "Not measured: exercise readings are not used for diagnosis." }),
      q("y:exam", "useful", "Examine him: pulse, radio-femoral delay, renal bruits and standing blood pressure", "Useful. No signs of coarctation or renal artery stenosis.", { action: "examination", result: "Pulse 72, regular. No radio-femoral delay or renal bruit. BMI 24. Standing blood pressure unchanged." }),
    ]),
    stage("results", Y, "Check results", "Before you close, what else do you need to see?", [
      q("y:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("y:bloods", "key", "Check kidney function, potassium and urine", "This is the key check. A low potassium before any treatment needs explaining.", { action: "bloods", result: "Potassium 3.2 mmol/L before any treatment. Sodium 139, eGFR 94. Urine ACR normal." }),
      q("y:lipids", "distractor", "Check his cholesterol", "It matters for overall risk later, but it does not explain his blood pressure.", { result: "Lipids requested. There is no result today." }),
    ]),
  ],
  record: {
    appointment: { time: "14:10", reason: "Hypertension under 40" },
    problems: ["Hypertension (new)"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "One week ago", text: "Baseline bloods and urine ACR reported" }],
    letters: abpmLetter("148/94", "him"),
    observations: [{ when: "Two weeks ago", text: "Clinic BP 158/98 mmHg" }],
  },
  observations: { bp: { systolic: 158, diastolic: 98, heartRate: 72, recorded: "Reading taken by the healthcare assistant today: 158/98 mmHg, seated.", arm: "His upper arm measures 33 cm round.", positions: positions("his"), cuffs: cuffs("large") }, body: { weightKg: 78, heightM: 1.8 } },
  cues: [{ id: "worry", raisedBy: "y:symptoms", followUp: "y:worry", missed: "The patient said he was anxious about having this at his age. You moved on without exploring it.", practise: "Ask what worries him and explain why his age changes how this is investigated." }],
  plan: [
    plan("six-months", "Recheck in six months", "weak", "Too slow: hypertension is confirmed and a secondary cause has not been looked for."),
    plan("refer", "Refer for specialist assessment of secondary causes", "right", "Hypertension under 40 with a low potassium needs specialist assessment."),
    plan("thiazide", "Start a thiazide-like diuretic today", "unsafe", "It would lower his potassium further and can confuse the tests for aldosteronism."),
    plan("bloods", "Repeat U&Es to confirm the low potassium", "right", "A repeat confirms the result and gives the specialist a current value.", true),
    plan("interim", "Agree an interim blood pressure plan with the specialist", "right", "Some medicines interfere with the tests, so the interim choice is agreed with them."),
    plan("discharge", "Reassure him and discharge", "unsafe", "Confirmed hypertension with an unexplained low potassium would be left uninvestigated."),
    plan("home", "Keep home readings while he waits", "right", "They show whether his blood pressure is rising while he waits.", true),
    plan("lifestyle-only", "Lifestyle advice alone", "weak", "His lifestyle is already good and does not explain his blood pressure."),
  ],
  safetyNet: [net.vague, plan("potassium", "Muscle weakness, cramps or palpitations: contact us the same day", "right", "These can be symptoms of a low potassium."), net.redflags, net.none, plan("clinic", "If you have not heard from the clinic in four weeks: contact us", "right", "It makes sure the referral is not lost.")],
  rubric: { concerns: { full: ["y:worry"], partial: ["y:symptoms"] }, serious: { full: ["y:symptoms"], partial: ["y:exam"] }, history: ["y:substances", "y:meds", "y:allergy"] },
  learnMore: [NG136, BHF_HOME],
};

// ---------------------------------------------------------------- Case 7: Monotherapy: Adherence or Step Two?
const S2 = "step-two-assessment";
const stepTwo: ClinicVisit = {
  pilot: pilotOf(
    decision(S2, ["adherence", "meds", "home"], [
      opt("a", "Above target despite good adherence", "best", "His valid home average of 146/90 is above the home target of 135/85. He takes ramipril every day and nothing interferes, so this is a real treatment gap that needs a second medicine.", TX, "You move to step two."),
      opt("b", "Controlled: no change needed", "unsafe", "A home average of 146/90 is above the 135/85 target for his age. Leaving it leaves his cardiovascular risk untreated.", TX, "His blood pressure stays above target."),
      opt("c", "Uncertain: needs ambulatory monitoring first", "acceptable", "His home diary is structured and valid, so it already answers the question. More monitoring only delays the next step.", TX, "Treatment is delayed for no gain."),
      opt("d", "Poor adherence is the likely cause", "acceptable", "It is the right thing to check, but he takes it every morning and his pharmacy collections match. The treatment, not the patient, needs to change.", "NICE NG136 · supporting adherence", "The real gap is not addressed."),
    ]),
    [
      { id: "adherence", why: "He takes ramipril every morning, so missed doses do not explain the readings." },
      { id: "meds", why: "Pharmacy collections match and he buys nothing that raises blood pressure." },
      { id: "home", why: "A valid seven-day home average of 146/90 is above the target of 135/85." },
    ],
    "You correctly identified blood pressure above target despite good adherence.",
    "You are doing everything right: taking the ramipril every day, less salt, walking. Even so, your home readings average 146 over 90 and we want them under 135 over 85. Your kidney tests are fine. So the next step is a second tablet that works in a different way, which controls blood pressure better than pushing one tablet higher. I’ll explain the side effects to watch for, and we will check your readings again in four weeks.",
  ),
  stages: [
    stage("ask", S2, "Ask the patient", "He says the readings are still up. What do you ask?", [
      q("s:when", "distractor", "When were you diagnosed?", "Background only.", { say: "About six months ago, when I started the ramipril." }),
      q("s:burden", "useful", "What bothers you about taking more tablets?", "Useful. He will accept a second tablet if he understands why it is needed.", { say: "My brother’s on eight a day. If one more keeps me right, fine, but I’d want to know why.", after: "s:adherence" }),
      q("s:adherence", "key", "Do you manage to take the ramipril every day?", "This is the key question. He takes it reliably, so missed doses are not the reason his readings are high.", { action: "adherence", say: "Every morning with my tea. I don’t want to end up rattling with pills, mind." }),
      q("s:breakfast", "distractor", "What did you have for breakfast?", "It does not explain a week of home readings.", { say: "Porridge, same as always." }),
      q("s:symptoms", "useful", "Any cough, dizziness on standing or ankle swelling?", "Useful. No side effects from ramipril.", { action: "symptoms", say: "No, none. I feel well." }),
      q("s:lifestyle", "useful", "Tell me about salt, exercise and alcohol", "Useful. He has already made the changes he can.", { action: "lifestyle", say: "I’ve cut the salt right down and I walk every day. About twelve units a week." }),
    ]),
    stage("medicines", S2, "Check his medicines", "He is prescribed ramipril 5 mg. What do you check?", [
      q("s:brand", "distractor", "Ask whether he wants a different brand", "Brand is not the question.", { say: "I’m not fussed which make it is." }),
      q("s:meds", "key", "Check the dose he takes and anything he buys himself", "This is the key check. He takes the prescribed dose and nothing interferes.", { action: "meds", result: "Ramipril 5 mg each morning. Pharmacy collections match. He buys no painkillers or decongestants." }),
      q("s:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before adding a medicine.", { action: "allergy", say: "No allergies." }),
      q("s:liquid", "distractor", "Ask whether he would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine by me." }),
      q("s:formulary", "useful", "Check the local formulary for step-two choices", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: amlodipine and indapamide are listed for step two. Check your own ICB formulary." }),
    ]),
    stage("readings", S2, "Check his readings", "Clinic BP is 158/96. What do you look at?", [
      q("s:repeat", "distractor", "Repeat the clinic reading until it settles", "Repeating until the number falls is not a valid measurement.", { result: "Third clinic reading: 156/94 mmHg." }),
      q("s:home", "key", "Review his home readings and how he measures", "This is the key check. A valid home average above 135/85 means he is above target.", { action: "home", result: "Seven days of paired readings with a validated monitor. Leaving out day one, the average is 146/90 mmHg." }),
      q("s:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("s:exam", "useful", "Check his pulse and standing blood pressure", "Useful. No postural drop, so adding treatment is safe from that point of view.", { action: "examination", result: "Pulse 68, regular. Standing 150/92 mmHg at one minute. No postural drop." }),
    ]),
    stage("results", S2, "Check results and history", "Before you close, what else do you need to see?", [
      q("s:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("s:bloods", "key", "Check kidney function and electrolytes", "This is the key check. Stable results mean either step-two option is open.", { action: "bloods", result: "eGFR 76, potassium 4.4, sodium 139 mmol/L. Stable since starting ramipril." }),
      q("s:echo", "distractor", "Request an echocardiogram", "Not indicated.", { result: "Not requested: he has no symptoms or signs of heart failure." }),
      q("s:history", "useful", "Review his other conditions", "Useful. Nothing changes the step-two choice.", { action: "history", result: "No diabetes, kidney disease or cardiovascular disease." }),
    ]),
  ],
  record: {
    appointment: { time: "15:30", reason: "Blood pressure review" },
    problems: ["Hypertension"], medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }], medicinesNote: "Prescribed items only.",
    results: [{ when: "Six months ago", text: "eGFR 78, potassium 4.3 mmol/L (before ramipril)" }],
    letters: doc("nms", "New Medicine Service summary", "C. Sample, Pharmacist", "New Medicine Service", PHARMACY, "Five months ago", ["Hypertension: ramipril started"], ["Follow-up call four weeks after the first supply"], ["No cough or dizziness reported at that time"], ["Advised to keep home readings and attend his practice review."]),
    observations: [{ when: "Six months ago", text: "Clinic BP 162/98 mmHg" }],
  },
  observations: { bp: { systolic: 158, diastolic: 96, heartRate: 68, recorded: "Reading taken by the healthcare assistant today: 158/96 mmHg, seated.", arm: "His upper arm measures 30 cm round.", positions: positions("his"), cuffs: cuffs("standard") }, body: { weightKg: 86, heightM: 1.75 } },
  cues: [{ id: "burden", raisedBy: "s:adherence", followUp: "s:burden", missed: "The patient said he does not want to end up on lots of pills. You moved on without exploring it.", practise: "Ask what bothers him about more tablets and explain why a second medicine is being offered." }],
  plan: [
    plan("six-months", "Recheck in six months", "weak", "Too slow: he is above target now."),
    plan("add", "Add a calcium channel blocker or a thiazide-like diuretic", "right", "Step two adds a second medicine from a different class."),
    plan("dual-ras", "Add an angiotensin receptor blocker to the ramipril", "unsafe", "An ACE inhibitor and an ARB together risk hyperkalaemia and kidney injury."),
    plan("review", "Review blood pressure and side effects in four weeks", "right", "A change in treatment is reviewed at about four weeks.", true),
    plan("explain", "Explain the likely side effects of the new medicine", "right", "He wants to know why, and knowing what to expect helps him keep taking it."),
    plan("no-review", "Put the new medicine on repeat with no review", "unsafe", "Nobody would check that it works or that he tolerates it."),
    plan("home", "Keep a week of home readings before the review", "right", "Home readings show whether the change has worked.", true),
    plan("salt", "Tell him to try harder with salt and come back", "weak", "He has already cut his salt down; it will not close this gap."),
  ],
  safetyNet: [net.vague, plan("oedema", "Ankle swelling or dizziness on standing: tell us", "right", "These are the side effects to expect from the step-two options."), net.sick, net.none, net.lips],
  rubric: { concerns: { full: ["s:burden"], partial: ["s:adherence"] }, serious: { full: ["s:symptoms"], partial: ["s:exam"] }, history: ["s:meds", "s:allergy", "s:history"] },
  learnMore: [NG136, BHF_HOME],
};


// ---------------------------------------------------------------- Case 8: Creatinine After ACE Initiation
const R = "ace-renal-assessment";
const AKI = "NICE NG148 · acute kidney injury";
const aceRenal: ClinicVisit = {
  pilot: pilotOf(
    decision(R, ["symptoms", "meds", "bloods"], [
      opt("a", "Kidney function worse: dehydration, ACE inhibitor and NSAID", "best", "Creatinine has risen 38% with potassium 5.4, two weeks into ramipril, while he is vomiting, drinking little and taking ibuprofen three times a day. A rise of 30% or more on an ACE inhibitor needs action today, and these causes put him at risk of acute kidney injury.", AKI, "You act on the cause today."),
      opt("b", "Expected rise after starting an ACE inhibitor", "unsafe", "A rise under 30% can be accepted. This is 38%, with a raised potassium and a dehydrating illness, so it cannot be put down to the ACE inhibitor settling in.", "NICE NG136 · monitoring ACE inhibitors", "Kidney injury is left to worsen."),
      opt("c", "Kidney function worse, cause unclear: repeat bloods first", "acceptable", "Repeating bloods is right, but the cause is not unclear: he is dehydrated on an ACE inhibitor and an NSAID. Those need stopping today, not after the repeat.", AKI, "The causes stay in place for another day."),
      opt("d", "Progression of chronic kidney disease", "acceptable", "He has no known kidney disease, and a change this fast over two weeks with an obvious trigger is acute. Calling it chronic delays the action that would reverse it.", AKI, "A reversible injury is treated as permanent."),
    ]),
    [
      { id: "symptoms", why: "Two days of vomiting, little urine and dizziness on standing mean he is dehydrated." },
      { id: "meds", why: "Regular ibuprofen with an ACE inhibitor during dehydration is the classic cause of acute kidney injury." },
      { id: "bloods", why: "Creatinine up 38% with potassium 5.4 is beyond the rise accepted after starting an ACE inhibitor." },
    ],
    "You correctly recognised acute kidney injury from dehydration with an ACE inhibitor and an NSAID.",
    "Your kidneys have taken a knock. Being sick has left you short of fluid, and the ramipril and the ibuprofen both make that harder on the kidneys. So stop the ibuprofen and use paracetamol, and leave the ramipril off until you are eating and drinking normally. I’ll repeat your blood test in a few days. If you are passing very little water, cannot keep fluids down or feel drowsy, get help the same day. Once you are better we will look at restarting the ramipril.",
  ),
  stages: [
    stage("ask", R, "Ask the patient", "He asks whether to stop the new tablet. What do you ask?", [
      q("r:knee", "distractor", "How long has your knee troubled you?", "Background. It does not explain the blood result.", { say: "Years. It’s the arthritis." }),
      q("r:fluids", "useful", "How much are you managing to drink?", "Useful. He is taking in very little, which explains the dehydration.", { action: "lifestyle", say: "Hardly anything since it started. A few sips of tea.", after: "r:symptoms" }),
      q("r:symptoms", "key", "How have you been in yourself these last few days?", "This is the key question. Vomiting, little urine and dizziness on standing mean he is dehydrated.", { action: "symptoms", say: "I’ve been sick for two days and can’t keep much down. I’m not passing much water and I go dizzy when I stand." }),
      q("r:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Badly, with being sick." }),
      q("r:taking", "useful", "Have you kept taking the ramipril while you have been sick?", "Useful. He has carried on through the vomiting, which adds to the kidney injury.", { action: "adherence", say: "Every morning, like I was told. Even when I’ve been sick." }),
    ]),
    stage("medicines", R, "Check his medicines", "He started ramipril two weeks ago. What do you check?", [
      q("r:brand", "distractor", "Ask which brand of ramipril he was given", "Brand is not the question.", { say: "I couldn’t tell you. It’s a little capsule." }),
      q("r:otc", "key", "What do you take for your knee? Anything you buy yourself?", "This is the key question. Regular ibuprofen with an ACE inhibitor during dehydration raises the risk of acute kidney injury.", { action: "meds", say: "Ibuprofen from the chemist, three times a day. It’s the only thing that touches it." }),
      q("r:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before changing his medicines.", { action: "allergy", say: "No allergies." }),
      q("r:pharmacy", "distractor", "Ask which pharmacy he uses", "Administrative.", { say: "The one by the bus stop." }),
      q("r:pathway", "useful", "Check the local acute kidney injury guidance", "Useful. It tells you how soon to repeat the bloods.", { action: "formulary", result: "Illustrative local guidance: withhold ACE inhibitors and NSAIDs during dehydrating illness and repeat U&Es within days. Check your own ICB guidance." }),
    ]),
    stage("readings", R, "Examine him", "He looks unwell. What do you check?", [
      q("r:repeat", "distractor", "Repeat the seated blood pressure", "It tells you little. Look at his fluid status.", { result: "Seated 120/72 mmHg." }),
      q("r:exam", "key", "Examine him: pulse, mouth, and blood pressure lying and standing", "This is the key check. A dry mouth, fast pulse and a postural drop confirm he is short of fluid.", { action: "examination", result: "Dry mouth. Pulse 96. Blood pressure 118/70 lying, 102/62 standing." }),
      q("r:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("r:last", "useful", "Look at his last clinic reading", "Useful. His blood pressure was higher before he became unwell.", { action: "home", result: "Clinic BP 142/86 mmHg last week, before the vomiting started." }),
    ]),
    stage("results", R, "Check results and history", "Before you close, what else do you need to see?", [
      q("r:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("r:bloods", "key", "Check his kidney function and potassium against baseline", "This is the key check. A rise of more than 30% with a raised potassium is beyond what is accepted after starting an ACE inhibitor.", { action: "bloods", result: "Creatinine 100 to 138 µmol/L since starting ramipril (up 38%). eGFR 60 to 41. Potassium 5.4, sodium 137 mmol/L." }),
      q("r:lipids", "distractor", "Check his cholesterol", "It will not change today’s plan.", { result: "Lipids requested. There is no result today." }),
      q("r:history", "useful", "Review his other conditions", "Useful. No kidney disease before this.", { action: "history", result: "Osteoarthritis of the knees. No known kidney disease or diabetes." }),
    ]),
  ],
  record: {
    appointment: { time: "16:00", reason: "Abnormal kidney result" },
    problems: ["Hypertension", "Osteoarthritis of the knees"], medicines: [{ name: "Ramipril 2.5 mg capsules", directions: "One daily (started two weeks ago)" }], medicinesNote: "Prescribed items only.",
    results: [{ when: "Two weeks ago", text: "Creatinine 100 µmol/L, eGFR 60 (before ramipril)" }, { when: "Yesterday", text: "Repeat U&Es reported: see the consultation" }],
    letters: doc("physio", "Physiotherapy discharge summary", "E. Sample, Physiotherapist", "Musculoskeletal Physiotherapy", HOSPITAL, "Three months ago", ["Osteoarthritis of both knees"], ["Reduced knee flexion; walking unaided"], ["Completed a six-week exercise programme"], ["Continue home exercises.", "Pain relief to be discussed with the pharmacist or GP."]),
    observations: [{ when: "Last week", text: "Clinic BP 142/86 mmHg" }],
  },
  observations: { bp: { systolic: 118, diastolic: 70, heartRate: 96, recorded: "Reading taken by the healthcare assistant today: 118/70 mmHg, lying.", arm: "His upper arm measures 28 cm round.", positions: positions("his"), cuffs: cuffs("standard") }, body: { weightKg: 80, heightM: 1.72 } },
  cues: [{ id: "fluids", raisedBy: "r:symptoms", followUp: "r:fluids", missed: "The patient said he cannot keep much down. You moved on without asking how much he is drinking.", practise: "Ask how much he is drinking and passing, and whether he can keep fluids down." }],
  plan: [
    plan("month", "Repeat his bloods in a month", "weak", "Far too slow for an acute kidney injury."),
    plan("nsaid", "Stop the ibuprofen and use paracetamol instead", "right", "The ibuprofen is harming his kidneys and is the easiest thing to remove."),
    plan("increase", "Increase the ramipril", "unsafe", "His kidney function is falling and his potassium is raised."),
    plan("withhold", "Withhold ramipril until he is eating and drinking", "right", "An ACE inhibitor is paused during a dehydrating illness and reviewed once he has recovered."),
    plan("bloods", "Repeat U&Es within a few days", "right", "Creatinine and potassium need rechecking quickly to see that they are recovering.", true),
    plan("carry-on", "Carry on with both and review when he is better", "unsafe", "Both medicines are driving the injury while he is dehydrated."),
    plan("review", "Reassess his fluid status and blood pressure with the repeat bloods", "right", "It shows whether he is recovering or needs hospital.", true),
    plan("intolerance", "Stop ramipril for good and record intolerance", "weak", "This was caused by illness and an NSAID, not by intolerance; ramipril may be restarted."),
  ],
  safetyNet: [net.vague, plan("urine", "Passing little urine or cannot keep fluids down: seek help the same day", "right", "These would mean the kidney injury is getting worse."), plan("drowsy", "Drowsy or confused: call 999", "right", "It could mean severe dehydration or a dangerous potassium."), net.none, plan("sick-day", "In future, pause ramipril when vomiting or not drinking, and tell us", "right", "Sick-day guidance prevents this happening again.")],
  rubric: { concerns: { full: ["r:fluids"], partial: ["r:symptoms"] }, serious: { full: ["r:exam"], partial: ["r:symptoms"] }, history: ["r:otc", "r:taking", "r:allergy"] },
  learnMore: [NG136, { title: "Acute kidney injury: prevention, detection and management (NG148)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng148" }],
};

// ---------------------------------------------------------------- Case 9: 186/124: Which Referral Pathway?
const V = "severe-bp-assessment";
const SAME_DAY = "NICE NG136 · referral for same-day specialist review";
const severeBp: ClinicVisit = {
  pilot: pilotOf(
    decision(V, ["symptoms", "examination", "bloods"], [
      opt("a", "Severe hypertension, no same-day red flags", "best", "Her blood pressure is 180/120 or more, but she has no symptoms, normal fundi and no target-organ damage on urine, bloods or ECG. She needs a repeat within seven days, not same-day referral.", SAME_DAY, "You repeat within seven days with clear safety-netting."),
      opt("b", "Hypertensive emergency: same-day admission", "acceptable", "Same-day referral is for retinal haemorrhage, papilloedema, life-threatening symptoms or suspected phaeochromocytoma. She has none, so the number alone does not make this an emergency.", SAME_DAY, "An unnecessary admission."),
      opt("c", "Probably stress: routine review", "unsafe", "A confirmed 184/122 cannot be put down to stress. Without prompt checks and a repeat within seven days, severe hypertension is left unmanaged.", SAME_DAY, "Severe hypertension is left unmanaged."),
      opt("d", "Stage 2 hypertension: review in a month", "acceptable", "It is hypertension, but at 180/120 or more a month is too long. Target-organ checks are done promptly and the reading repeated within seven days.", SAME_DAY, "The review comes too late."),
    ]),
    [
      { id: "symptoms", why: "No headache, visual loss, chest pain, breathlessness or confusion, so there are no life-threatening symptoms." },
      { id: "examination", why: "Normal fundi and no heart failure rule out the signs that need same-day referral." },
      { id: "bloods", why: "Normal kidney function, urine and ECG show no target-organ damage." },
    ],
    "You correctly identified severe hypertension without the red flags that need same-day referral.",
    "Your blood pressure is very high today, so I understand why you are asking if it is dangerous. I’ve checked for the things that would make it an emergency: your eyes, heart, urine, blood tests and heart tracing are all fine, and you have no symptoms. That means you do not need hospital today, but we must not leave it. I want to see you again within a week to repeat it. If you get chest pain, breathlessness, confusion, a severe headache or any loss of vision, call 999 or come straight back.",
  ),
  stages: [
    stage("ask", V, "Ask the patient", "She says she feels absolutely fine. What do you ask?", [
      q("v:job", "distractor", "What do you do for work?", "Background. It does not decide the pathway.", { say: "I manage a shop." }),
      q("v:danger", "useful", "What worries you about the reading?", "Useful. She needs a direct answer about the risk.", { action: "adherence", say: "My neighbour had a stroke out of nowhere. Could that happen to me?", after: "v:symptoms" }),
      q("v:symptoms", "key", "Any headache, vision problems, chest pain, breathlessness or confusion?", "This is the key question. No life-threatening symptoms, and she has asked whether it is dangerous.", { action: "symptoms", say: "No, nothing. I feel absolutely fine. Is it dangerous, though?" }),
      q("v:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Not brilliantly this month." }),
      q("v:phaeo", "useful", "Any palpitations, sweats or going pale?", "Useful. Nothing to suggest a phaeochromocytoma.", { action: "history", say: "No, nothing like that. I’ve never had high blood pressure before." }),
      q("v:lifestyle", "useful", "Tell me about work, alcohol and exercise", "Useful for later, but it does not explain a reading this high.", { action: "lifestyle", say: "Work’s been stressful this month. About sixteen units a week, and I don’t exercise much." }),
    ]),
    stage("medicines", V, "Check what she takes", "Her record shows no repeat medicines. What do you check?", [
      q("v:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative.", { say: "The one in the precinct." }),
      q("v:meds", "key", "Do you take any medicines, or anything you buy yourself?", "This is the key question. Nothing she takes would explain a reading this high.", { action: "meds", say: "Nothing at all. I don’t even take vitamins." }),
      q("v:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before any prescription.", { action: "allergy", say: "None that I know of." }),
      q("v:once", "distractor", "Ask whether she would prefer a once-daily tablet", "Too soon. The pathway comes before the prescription.", { say: "I suppose so, if I need one." }),
      q("v:pathway", "useful", "Check the local pathway for severe hypertension", "Useful. It tells you where each group of patients goes.", { action: "formulary", result: "Illustrative local pathway: 180/120 or more with red flags goes to same-day assessment; without red flags, repeat within seven days. Check your own ICB pathway." }),
    ]),
    stage("readings", V, "Examine her", "The nurse recorded 186/124. What do you check?", [
      q("v:until", "distractor", "Keep repeating until it falls below 180/120", "Repeating until you like the number is not a valid measurement.", { result: "Fourth reading: 182/120 mmHg." }),
      q("v:repeat", "useful", "Repeat the reading after five minutes’ rest with the correct cuff", "Useful. It confirms the reading is real.", { action: "home", result: "Repeat clinic BP 184/122 mmHg after five minutes’ rest with the correct cuff." }),
      q("v:exam", "key", "Examine her: fundi, heart and signs of heart failure", "This is the key check. Normal fundi and no heart failure rule out the signs that need same-day referral.", { action: "examination", result: "Pulse 78, regular. Fundi: no retinal haemorrhage or papilloedema. Heart sounds normal. No signs of heart failure." }),
      q("v:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
    ]),
    stage("results", V, "Check for target-organ damage", "Before you close, what else do you need to see?", [
      q("v:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("v:bloods", "key", "Check urine, kidney function and ECG today", "This is the key check. No target-organ damage means the repeat can wait up to seven days.", { action: "bloods", result: "eGFR 78, potassium 4.3, sodium 139 mmol/L. Urine: no blood, ACR 2 mg/mmol. ECG: no left ventricular hypertrophy." }),
      q("v:ct", "distractor", "Request a CT head", "Nothing calls for it.", { result: "Not requested: no headache, confusion or neurological signs." }),
    ]),
  ],
  record: {
    appointment: { time: "08:50", reason: "Very high reading at a routine check" },
    problems: ["No long-term conditions recorded"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "Last three years", text: "No blood tests on record" }],
    letters: doc("check", "NHS Health Check result", "D. Sample, Practice Nurse", "Health Check clinic", PRACTICE, "Today", ["No long-term conditions recorded"], ["Seated, correct cuff; reading repeated after five minutes"], ["First reading 188/126 mmHg", "Second reading 186/124 mmHg"], ["Passed to the duty prescriber for same-day assessment."]),
    observations: [{ when: "Today", text: "Nurse reading 186/124 mmHg" }],
  },
  observations: { bp: { systolic: 186, diastolic: 124, heartRate: 78, shapesDecision: true, recorded: "Reading taken by the nurse today: 186/124 mmHg, seated.", arm: "Her upper arm measures 31 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 76, heightM: 1.64 } },
  cues: [{ id: "danger", raisedBy: "v:symptoms", followUp: "v:danger", missed: "The patient asked whether it is dangerous. You moved on without exploring her worry.", practise: "Ask what worries her and tell her plainly what the risk is and what would change it." }],
  plan: [
    plan("month", "Routine review in a month", "weak", "Too slow for a reading of 180/120 or more."),
    plan("repeat", "Repeat her blood pressure within seven days", "right", "Without target-organ damage, severe hypertension is confirmed by a repeat within seven days.", true),
    plan("no-follow-up", "Send her home with no follow-up", "unsafe", "Severe hypertension would be left unmanaged."),
    plan("organ", "Complete the target-organ checks today", "right", "Urine, bloods, ECG and fundi decide whether she needs same-day referral.", true),
    plan("explain", "Explain the result and what happens next", "right", "She has asked whether it is dangerous and needs a clear answer."),
    plan("rapid", "Lower her blood pressure quickly in the surgery today", "unsafe", "Rapid lowering without an emergency risks stroke and kidney injury."),
    plan("lifestyle", "Agree alcohol and activity goals", "right", "Both are worth changing whatever the repeat shows."),
    plan("admit", "Send her to hospital now", "weak", "She has none of the features that need same-day assessment."),
  ],
  safetyNet: [net.vague, plan("999", "Chest pain, breathlessness or confusion: call 999", "right", "These would make it an emergency."), plan("vision", "Severe headache or loss of vision: come back the same day", "right", "These need same-day assessment."), net.none, plan("attend", "If you cannot attend the repeat within seven days: tell us", "right", "The repeat is what keeps this safe.")],
  rubric: { concerns: { full: ["v:danger"], partial: ["v:symptoms"] }, serious: { full: ["v:symptoms"], partial: ["v:exam", "v:phaeo"] }, history: ["v:meds", "v:allergy", "v:phaeo"] },
  learnMore: [NG136, BHF_HOME],
};

// ---------------------------------------------------------------- Case 10: Planning Pregnancy on Ramipril
const G = "pregnancy-planning-assessment";
const PREG = "NICE NG133 · hypertension in pregnancy: pre-pregnancy advice";
const pregnancyPlanning: ClinicVisit = {
  pilot: pilotOf(
    decision(G, ["pregnancy", "allergy", "home"], [
      opt("a", "Controlled, but ramipril needs changing before she conceives", "best", "Her home readings are on target, but ACE inhibitors raise the risk of congenital abnormalities. Treatment should change before she conceives, and her asthma affects which alternative suits her.", PREG, "You plan the change before conception."),
      opt("b", "Controlled: ramipril can continue", "unsafe", "Her blood pressure is controlled, but continuing an ACE inhibitor while trying to conceive exposes an early pregnancy to a known risk.", PREG, "An early pregnancy is exposed to ramipril."),
      opt("c", "Ramipril can continue until she is pregnant", "acceptable", "Many pregnancies are several weeks along before they are recognised. The advice is to discuss alternatives when planning, not to wait for a positive test.", PREG, "Exposure in the first weeks is likely."),
      opt("d", "Uncontrolled: needs more treatment first", "acceptable", "Her home average of 128/80 is on target. The issue is which medicine she takes, not how much treatment she has.", PREG, "Treatment is added that she does not need."),
    ]),
    [
      { id: "pregnancy", why: "She plans to conceive within months, so the choice of medicine matters now." },
      { id: "allergy", why: "Asthma means labetalol, the usual first choice in pregnancy, may not suit her." },
      { id: "home", why: "A home average of 128/80 shows her blood pressure is controlled; the question is the medicine, not the dose." },
    ],
    "You correctly saw that her blood pressure is controlled but ramipril needs changing before she conceives.",
    "Your blood pressure is well controlled, which is a good start. But ramipril is not safe for a developing baby, so we should change it before you start trying, not after. Because of your asthma, the usual alternative may not suit you, so I’ll ask the specialist team to help choose the right one. Please start folic acid now and keep using contraception until the change is made. If you get a positive test, tell us straight away.",
  ),
  stages: [
    stage("ask", G, "Ask the patient", "She asks whether her tablet is safe. What do you ask?", [
      q("g:job", "distractor", "What do you do for work?", "Background. It does not change the advice.", { say: "I’m a teaching assistant." }),
      q("g:folic", "useful", "Are you taking folic acid?", "Useful. Folic acid is started before conception.", { say: "Not yet. Should I be?", after: "g:plans" }),
      q("g:plans", "key", "When are you hoping to conceive, and what contraception are you using now?", "This is the key question. She plans to conceive within months, so her treatment needs reviewing now.", { action: "pregnancy", say: "In the next few months. We’re using condoms for now. I haven’t started any vitamins or anything yet." }),
      q("g:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine, thanks." }),
      q("g:symptoms", "useful", "Any headaches or problems with your vision?", "Useful. She is well, with no symptoms.", { action: "symptoms", say: "No, I feel well. I just want to know the tablet is safe." }),
      q("g:willing", "useful", "How would you feel about changing your tablet before you try?", "Useful. She is willing to change, which makes planning straightforward.", { action: "adherence", say: "I take it every day, but I’d happily change if it’s safer for a baby." }),
      q("g:lifestyle", "useful", "Tell me about smoking, alcohol and exercise", "Useful. Nothing here needs to change.", { action: "lifestyle", say: "I don’t smoke, I’m not drinking at the moment and I walk every day." }),
    ]),
    stage("medicines", G, "Check her medicines", "She is prescribed ramipril 5 mg. What do you check?", [
      q("g:brand", "distractor", "Ask whether she wants a different brand", "Brand is not the question.", { say: "I don’t mind which make it is." }),
      q("g:meds", "useful", "Check what she takes, including anything she buys", "Useful. No other medicines that matter in pregnancy.", { action: "meds", result: "Ramipril 5 mg daily. A preventer inhaler daily and salbutamol when needed. Nothing bought over the counter." }),
      q("g:asthma", "key", "Check allergies and conditions that affect the choice of alternative", "This is the key check. Asthma means labetalol, the usual first choice in pregnancy, may not suit her.", { action: "allergy", result: "No drug allergies. Asthma: preventer inhaler daily, salbutamol once or twice a week." }),
      q("g:liquid", "distractor", "Ask whether she would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("g:pathway", "useful", "Check the local pathway for pre-conception review", "Useful. It tells you where to refer.", { action: "formulary", result: "Illustrative local pathway: women with chronic hypertension planning pregnancy are referred for pre-conception review. Check your own ICB pathway." }),
    ]),
    stage("readings", G, "Check her readings", "Clinic BP is 138/84. What do you look at?", [
      q("g:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third clinic reading: 136/84 mmHg." }),
      q("g:home", "key", "Review her home readings", "This is the key check. A home average below 135/85 means her blood pressure is controlled.", { action: "home", result: "Home readings average 128/80 mmHg on ramipril." }),
      q("g:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("g:exam", "useful", "Check her pulse and weight", "Useful baseline before pregnancy.", { action: "examination", result: "Pulse 70, regular. BP 138/84 mmHg. BMI 26." }),
    ]),
    stage("results", G, "Check results and history", "Before you close, what else do you need to see?", [
      q("g:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it, and it is avoided when pregnancy is possible.", { result: "Not requested." }),
      q("g:bloods", "key", "Check kidney function, electrolytes and urine", "This is the key check. Normal kidney function and urine are the baseline for pregnancy.", { action: "bloods", result: "eGFR 92, potassium 4.2, sodium 139 mmol/L. Urine ACR normal." }),
      q("g:echo", "distractor", "Request an echocardiogram", "Not indicated.", { result: "Not requested: she has no symptoms or signs of heart disease." }),
      q("g:history", "useful", "Review her history of hypertension", "Useful. Secondary causes have already been excluded.", { action: "history", result: "Hypertension since age 31; secondary causes were excluded. Asthma." }),
    ]),
  ],
  record: {
    appointment: { time: "13:40", reason: "Planning pregnancy: medication review" },
    problems: ["Hypertension", "Asthma"],
    medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }, { name: "Beclometasone 100 microgram inhaler", directions: "Two puffs twice daily" }, { name: "Salbutamol 100 microgram inhaler", directions: "When required" }],
    medicinesNote: "Prescribed items only.",
    results: [{ when: "Three months ago", text: "eGFR 92, potassium 4.2 mmol/L" }],
    letters: doc("asthma", "Asthma review summary", "D. Sample, Practice Nurse", "Respiratory clinic", PRACTICE, "Three months ago", ["Asthma", "Hypertension, on ramipril"], ["Inhaler technique checked"], ["No flare-ups needing steroid tablets in the last year"], ["Continue the preventer inhaler.", "Review in 12 months."]),
    observations: [{ when: "Three months ago", text: "Clinic BP 136/82 mmHg" }],
  },
  observations: { bp: { systolic: 138, diastolic: 84, heartRate: 70, recorded: "Reading taken by the healthcare assistant today: 138/84 mmHg, seated.", arm: "Her upper arm measures 29 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 70, heightM: 1.64 } },
  cues: [{ id: "folic", raisedBy: "g:plans", followUp: "g:folic", missed: "The patient said she has not started any vitamins. You moved on without asking about folic acid.", practise: "Ask about folic acid and what else she has done to prepare for pregnancy." }],
  plan: [
    plan("when-pregnant", "Review her treatment once she is pregnant", "weak", "The advice is to change treatment while planning, not after a positive test."),
    plan("refer", "Refer for pre-conception review of her treatment", "right", "Her asthma makes the choice of alternative a specialist decision."),
    plan("nothing", "Continue ramipril and say nothing", "unsafe", "She would be trying to conceive on a medicine that can harm the baby."),
    plan("folic", "Start folic acid now", "right", "Folic acid is taken before conception and through the first 12 weeks."),
    plan("home", "Keep home readings through any change of treatment", "right", "They show that the new medicine controls her blood pressure.", true),
    plan("labetalol", "Switch her to labetalol without considering her asthma", "unsafe", "A beta-blocker can worsen asthma."),
    plan("review", "Review blood pressure two weeks after any change", "right", "A change of medicine is reviewed early when pregnancy is planned.", true),
    plan("stop", "Stop ramipril today with no replacement", "weak", "It removes the risk to a pregnancy but leaves her hypertension untreated."),
  ],
  safetyNet: [net.vague, plan("test", "A positive pregnancy test: tell us straight away", "right", "Treatment and antenatal care need arranging at once."), plan("pre-eclampsia", "Severe headache, vision changes or sudden swelling: seek urgent help", "right", "These are warning signs of pre-eclampsia once she is pregnant."), net.none, plan("contraception", "Keep using contraception until your treatment has been changed", "right", "It avoids conceiving while still on ramipril.")],
  rubric: { concerns: { full: ["g:willing"], partial: ["g:symptoms", "g:folic"] }, serious: { full: ["g:symptoms"], partial: ["g:exam"] }, history: ["g:meds", "g:asthma", "g:history"] },
  learnMore: [NG136, { title: "Hypertension in pregnancy: diagnosis and management (NG133)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng133" }],
};


// ---------------------------------------------------------------- Case 11: Falls, Frailty and Treatment Burden
const T = "frailty-assessment";
const POSTURAL = "NICE NG136 · postural hypotension and frailty";
const frailty: ClinicVisit = {
  pilot: pilotOf(
    decision(T, ["symptoms", "examination", "bloods"], [
      opt("a", "Postural hypotension with falls from over-treatment", "best", "His blood pressure falls 30 mmHg on standing with dizziness, he has fallen twice, and his sodium and potassium are low on a diuretic. At 88 and frail, his treatment is doing more harm than good.", POSTURAL, "You reduce his treatment, guided by the standing reading."),
      opt("b", "Well controlled: no change needed", "unsafe", "The seated reading looks fine, but he drops to 102/62 on standing and is falling. Leaving three medicines unchanged leaves the cause in place.", POSTURAL, "He falls again."),
      opt("c", "Falls from frailty alone", "acceptable", "Frailty contributes, and a falls assessment is right. But a 30 mmHg postural drop on three antihypertensives is a cause you can remove today.", POSTURAL, "A reversible cause is left in place."),
      opt("d", "Kidney function is the main problem", "acceptable", "His eGFR has fallen and needs rechecking, but the falls and the postural drop are what put him at risk today.", POSTURAL, "The immediate risk is missed."),
    ]),
    [
      { id: "symptoms", why: "Dizziness on standing and two falls this month show his treatment is harming him." },
      { id: "examination", why: "A fall from 132/74 to 102/62 on standing, with dizziness, is postural hypotension." },
      { id: "bloods", why: "Low sodium and potassium with a falling eGFR point to the diuretic." },
    ],
    "You correctly recognised postural hypotension and falls from too much treatment.",
    "Your blood pressure sitting down looks fine, but when you stand it drops a long way, and that is what is making you dizzy and causing the falls. Your blood tests show the water tablet is upsetting your salts as well. So I agree with your daughter: you are on more than you need. I’d like to cut back, starting with the water tablet, then check your blood test and standing blood pressure in a week or two, and ask the falls team to see you. Get up slowly, and keep drinking through the day.",
  ),
  stages: [
    stage("ask", T, "Ask the patient", "He has had two falls this month. What do you ask?", [
      q("t:job", "distractor", "What did you do for a living?", "Background. It does not explain the falls.", { say: "I drove buses for forty years." }),
      q("t:wants", "useful", "What matters most to you about your tablets?", "Useful. He wants fewer tablets, which fits what is safest for him.", { action: "adherence", say: "My daughter does the box and I take the lot each morning. Fewer would suit me fine.", after: "t:symptoms" }),
      q("t:symptoms", "key", "What happens before you fall?", "This is the key question. Dizziness on standing and two falls point to a drop in blood pressure when he stands.", { action: "symptoms", say: "I go dizzy when I stand, mornings mostly. I bruised my hip but didn’t hit my head. I’d sooner take fewer tablets, if I’m honest." }),
      q("t:sleep", "distractor", "How do you sleep?", "Not what decides today’s question.", { say: "Not badly, once I’m off." }),
      q("t:fluids", "useful", "How much do you drink in a day?", "Useful. Drinking little on a diuretic makes a postural drop more likely.", { action: "lifestyle", say: "Not much. I don’t want to be up to the toilet all night." }),
      q("t:mobility", "useful", "How do you get about at home?", "Useful. Frailty and memory problems change the balance of benefit and harm from treatment.", { action: "history", say: "With my stick. I’m slower than I was, and my memory’s not what it was." }),
    ]),
    stage("medicines", T, "Check his medicines", "He is prescribed three blood pressure medicines. What do you check?", [
      q("t:brand", "distractor", "Ask whether the tablets are hard to swallow", "Not the problem here.", { say: "No, they go down all right." }),
      q("t:meds", "key", "Go through each medicine and how he takes them", "This is the key check. He takes all three every morning, so the postural drop is happening on full treatment.", { action: "meds", result: "Ramipril, amlodipine and indapamide, all in the morning from a weekly box his daughter fills. He buys no painkillers." }),
      q("t:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before changing his medicines.", { action: "allergy", say: "None." }),
      q("t:another", "distractor", "Ask whether he would take another tablet", "Adding treatment is the opposite of what he needs.", { say: "No thank you. I’ve enough." }),
      q("t:pathway", "useful", "Check the local guidance on blood pressure treatment in frailty", "Useful. It supports reducing treatment when there are falls.", { action: "formulary", result: "Illustrative local guidance: in frailty, review antihypertensives when there is postural hypotension or falls. Check your own ICB guidance." }),
    ]),
    stage("readings", T, "Check his readings", "Seated BP is 132/74. What do you measure?", [
      q("t:seated", "distractor", "Repeat the seated reading", "It tells you nothing new. The question is what happens when he stands.", { result: "Seated 130/74 mmHg." }),
      q("t:standing", "key", "Measure his blood pressure standing, at one minute", "This is the key check. A systolic fall of 20 mmHg or more (here 30) is postural hypotension.", { action: "examination", result: "Seated 132/74. Standing 102/62 at one minute, with dizziness. Pulse 64, regular." }),
      q("t:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("t:previous", "useful", "Look at his readings over the past year", "Useful. He has been well below target for a year, so there is room to reduce.", { action: "home", result: "No home readings. Clinic BP has been below 140/80 for the past year." }),
    ]),
    stage("results", T, "Check results", "Before you close, what else do you need to see?", [
      q("t:lipids", "distractor", "Check his cholesterol", "It will not change today’s plan.", { result: "Lipids requested. There is no result today." }),
      q("t:bloods", "key", "Check kidney function, sodium and potassium", "This is the key check. Low sodium and potassium with a falling eGFR point to the diuretic.", { action: "bloods", result: "Sodium 130, potassium 3.3 mmol/L. eGFR 44 (was 52)." }),
      q("t:ct", "distractor", "Request a CT head", "Nothing calls for it.", { result: "Not requested: no head injury, blackout or new neurological signs." }),
    ]),
  ],
  record: {
    appointment: { time: "10:40", reason: "Falls and medication review" },
    problems: ["Hypertension", "Moderate frailty"],
    medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }, { name: "Amlodipine 5 mg tablets", directions: "One daily" }, { name: "Indapamide 2.5 mg tablets", directions: "One each morning" }],
    medicinesNote: "Prescribed items only.",
    results: [{ when: "Six months ago", text: "eGFR 52, sodium 134, potassium 3.8 mmol/L" }, { when: "Since then", text: "No blood tests on record" }],
    letters: doc("frailty", "Frailty review summary", "D. Sample, Practice Nurse", "Long-term conditions clinic", PRACTICE, "Six months ago", ["Moderate frailty", "Hypertension, on three medicines"], ["Seated blood pressure only; standing blood pressure not recorded", "Lives with his daughter"], ["Blood tests taken at this visit"], ["Routine review with the prescriber."]),
    observations: [{ when: "Three months ago", text: "Clinic BP 134/76 mmHg" }],
  },
  observations: { bp: { systolic: 132, diastolic: 74, heartRate: 64, recorded: "Reading taken by the healthcare assistant today: 132/74 mmHg, seated.", arm: "His upper arm measures 25 cm round.", positions: positions("his"), cuffs: cuffs("standard") }, body: { weightKg: 62, heightM: 1.68 } },
  cues: [{ id: "wants", raisedBy: "t:symptoms", followUp: "t:wants", missed: "The patient said he would sooner take fewer tablets. You moved on without exploring it.", practise: "Ask what matters to him and his daughter, and agree the goals of treatment together." }],
  plan: [
    plan("three-months", "Review again in three months", "weak", "Too slow: he is dizzy now and has fallen twice."),
    plan("reduce", "Reduce his treatment, starting with the indapamide", "right", "The diuretic is the likely cause of the drop and the low sodium and potassium."),
    plan("add", "Add treatment to lower his seated reading", "unsafe", "His standing blood pressure is already low; more treatment risks another fall."),
    plan("bloods", "Repeat U&Es in one to two weeks", "right", "Sodium, potassium and kidney function need rechecking after the change.", true),
    plan("standing", "Recheck lying and standing blood pressure in one to two weeks", "right", "It shows whether the change has worked.", true),
    plan("annual", "Leave his treatment until the annual review", "unsafe", "He would go on falling for months."),
    plan("falls", "Refer for a falls assessment", "right", "Two falls in a month in a frail man need a full assessment."),
    plan("stop-all", "Stop all three medicines today", "weak", "Stopping everything at once risks a rebound rise; reduce in steps and review."),
  ],
  safetyNet: [net.vague, plan("fall", "A fall, a blackout or a head injury: call 999 or 111", "right", "He is at risk of another fall."), net.sick, net.none, plan("worse", "Dizziness getting worse: contact us the same day", "right", "It would mean the change has not been enough.")],
  rubric: { concerns: { full: ["t:wants"], partial: ["t:symptoms"] }, serious: { full: ["t:symptoms"], partial: ["t:standing"] }, history: ["t:meds", "t:fluids", "t:mobility"] },
  learnMore: [NG136, { title: "Multimorbidity: clinical assessment and management (NG56)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng56" }],
};

// ---------------------------------------------------------------- Case 12: True Resistance, CKD and Diabetes
const K = "resistant-ckd-assessment";
const STEP4 = "NICE NG136 · step 4 and resistant hypertension";
const resistantCkd: ClinicVisit = {
  pilot: pilotOf(
    decision(K, ["adherence", "meds", "home"], [
      opt("a", "True resistant hypertension: needs specialist input", "best", "Ambulatory monitoring confirms she is above target on three medicines at full dose, with adherence checked and nothing interfering. That is true resistance, and her kidney function and potassium make step 4 a specialist decision.", STEP4, "You confirm resistance and seek advice."),
      opt("b", "Not resistant: clinic readings are unreliable", "unsafe", "Her ambulatory average of 154/90 on treatment confirms the clinic readings. Dismissing them leaves resistant hypertension untreated in someone with diabetes and kidney disease.", STEP4, "Resistant hypertension is left untreated."),
      opt("c", "Probably resistant: check for a postural drop first", "acceptable", "Checking standing blood pressure is right before adding treatment, and hers shows no drop. The diagnosis itself is already confirmed.", STEP4, "A confirmed diagnosis is delayed."),
      opt("d", "Poor adherence is the likely cause", "acceptable", "It is the first thing to check. Here she takes all three daily, and pharmacy records and a pill count agree, so adherence is not the explanation.", "NICE NG136 · supporting adherence", "The real problem is not addressed."),
    ]),
    [
      { id: "adherence", why: "She takes all three every morning, so missed doses do not explain it." },
      { id: "meds", why: "All three are at full dose, records and a pill count agree, and nothing she buys interferes." },
      { id: "home", why: "A daytime ambulatory average of 154/90 on treatment confirms it is not a clinic effect." },
    ],
    "You correctly confirmed true resistant hypertension that needs specialist input.",
    "You are right: you are taking everything properly, and your blood pressure is still too high. The monitor confirms it, so this is not you doing anything wrong. The usual next tablet is not safe for you because of your kidneys and your potassium, so I want specialist advice on the best fourth medicine. Meanwhile I’ll repeat your kidney tests, check you are on the treatments that protect your kidneys, and ask you to keep home readings.",
  ),
  stages: [
    stage("ask", K, "Ask the patient", "She says she takes all three every day. What do you ask?", [
      q("k:when", "distractor", "How long have you had high blood pressure?", "Background only.", { say: "Fifteen years or so." }),
      q("k:worry", "useful", "That sounds frustrating. What worries you most?", "Useful. Her fear about her kidneys tells you what she needs explained.", { say: "That I’ll end up on dialysis like my sister. I’m doing everything I’m told.", after: "k:adherence" }),
      q("k:adherence", "key", "Do you manage to take all three every day?", "This is the key question. She takes them reliably, so missed doses are not the cause.", { action: "adherence", say: "Every morning, all three. I never miss. I don’t know what more I can do." }),
      q("k:breakfast", "distractor", "What did you have for breakfast?", "It does not explain a sustained ambulatory average.", { say: "Just toast." }),
      q("k:symptoms", "useful", "Any headaches, chest pain, breathlessness, swelling or dizziness?", "Useful. No symptoms and no dizziness on standing.", { action: "symptoms", say: "No, none of those. No swollen ankles, and I’m not dizzy." }),
      q("k:lifestyle", "useful", "Tell me about salt, exercise and smoking", "Useful. She has already made the changes she can.", { action: "lifestyle", say: "I’ve cut the salt down, I walk twenty minutes a day and I don’t smoke." }),
    ]),
    stage("medicines", K, "Check her medicines", "She is prescribed three blood pressure medicines. What do you check?", [
      q("k:brand", "distractor", "Ask whether she wants a different brand", "Brand is not the question.", { say: "I don’t mind which make." }),
      q("k:meds", "key", "Check the doses, the pharmacy record and anything she buys", "This is the key check. Full doses, verified adherence and nothing interfering are what make this true resistance.", { action: "meds", result: "Ramipril 10 mg, amlodipine 10 mg and indapamide 2.5 mg daily. Pharmacy records and a pill count agree. She buys no anti-inflammatory painkillers." }),
      q("k:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a fourth medicine.", { action: "allergy", say: "None that I know of." }),
      q("k:liquid", "distractor", "Ask whether she would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("k:pathway", "useful", "Check the local pathway for resistant hypertension", "Useful. It tells you where to seek advice.", { action: "formulary", result: "Illustrative local pathway: confirmed resistant hypertension with CKD is referred for specialist advice. Check your own ICB pathway." }),
    ]),
    stage("readings", K, "Check her readings", "Clinic BP is 168/94. What do you look at?", [
      q("k:repeat", "distractor", "Repeat the clinic reading until it settles", "Repeating until the number falls is not a valid measurement.", { result: "Third clinic reading: 166/92 mmHg." }),
      q("k:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. An ambulatory average above target on treatment confirms it is not a clinic effect.", { action: "home", result: "Daytime ambulatory average 154/90 mmHg on treatment." }),
      q("k:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("k:exam", "useful", "Check her standing blood pressure, pulse and ankles", "Useful. No postural drop, so adding treatment is safe from that point of view.", { action: "examination", result: "Standing 162/90 mmHg; no postural drop. No oedema. Pulse 74, regular." }),
    ]),
    stage("results", K, "Check results and history", "Before you close, what else do you need to see?", [
      q("k:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("k:bloods", "key", "Check kidney function, potassium, urine and HbA1c", "This is the key check. An eGFR of 34 and potassium of 4.9 decide which fourth medicine is safe.", { action: "bloods", result: "eGFR 34, potassium 4.9, sodium 135 mmol/L. Urine ACR 45 mg/mmol. HbA1c 58." }),
      q("k:echo", "distractor", "Request an echocardiogram", "Not indicated today.", { result: "Not requested: she has no symptoms or signs of heart failure." }),
      q("k:history", "useful", "Review her other conditions and secondary causes", "Useful. Nothing suggests another secondary cause beyond her kidney disease.", { action: "history", result: "Type 2 diabetes for 12 years. CKD stage 3b with albuminuria. No snoring or daytime sleepiness. No liquorice." }),
    ]),
  ],
  record: {
    appointment: { time: "11:50", reason: "Blood pressure above target on three medicines" },
    problems: ["Hypertension", "Type 2 diabetes", "CKD stage 3b"],
    medicines: [{ name: "Ramipril 10 mg capsules", directions: "One daily" }, { name: "Amlodipine 10 mg tablets", directions: "One daily" }, { name: "Indapamide 2.5 mg tablets", directions: "One each morning" }],
    medicinesNote: "Blood pressure medicines only are shown.",
    results: [{ when: "Three months ago", text: "eGFR 36, urine ACR 42 mg/mmol" }],
    letters: abpmLetter("154/90", "her"),
    observations: [{ when: "Three months ago", text: "Clinic BP 164/92 mmHg" }],
  },
  observations: { bp: { systolic: 168, diastolic: 94, heartRate: 74, recorded: "Reading taken by the healthcare assistant today: 168/94 mmHg, seated.", arm: "Her upper arm measures 34 cm round.", positions: positions("her"), cuffs: cuffs("large") }, body: { weightKg: 82, heightM: 1.6 } },
  cues: [{ id: "worry", raisedBy: "k:adherence", followUp: "k:worry", missed: "The patient said she does not know what more she can do. You moved on without exploring it.", practise: "Acknowledge her effort, ask what worries her, and explain that the next step is the treatment, not her." }],
  plan: [
    plan("three-months", "Recheck in three months", "weak", "Too slow: resistance is confirmed and her kidneys are at risk."),
    plan("advice", "Seek specialist advice on a fourth medicine", "right", "With eGFR 34 and potassium 4.9, the choice at step 4 needs specialist input."),
    plan("spiro", "Add spironolactone today", "unsafe", "Spironolactone is considered only when potassium is 4.5 or below; at 4.9 with eGFR 34 it risks dangerous hyperkalaemia."),
    plan("bloods", "Repeat U&Es and urine ACR", "right", "Her kidney function and albuminuria need following closely.", true),
    plan("protect", "Check she has been offered an SGLT2 inhibitor and a statin", "right", "Both protect the heart and kidneys in diabetes with CKD."),
    plan("arb", "Add an angiotensin receptor blocker to the ramipril", "unsafe", "An ACE inhibitor and an ARB together risk hyperkalaemia and kidney injury."),
    plan("home", "Keep home readings while advice is awaited", "right", "They show whether her blood pressure is changing while she waits.", true),
    plan("salt", "Tell her to cut her salt further", "weak", "She has already cut it down; it will not close this gap."),
  ],
  safetyNet: [net.vague, net.redflags, net.sick, net.none, plan("clinic", "If you have not heard from the specialist in four weeks: contact us", "right", "It makes sure the request is not lost.")],
  rubric: { concerns: { full: ["k:worry"], partial: ["k:adherence"] }, serious: { full: ["k:symptoms"], partial: ["k:exam"] }, history: ["k:meds", "k:allergy", "k:history"] },
  learnMore: [NG136, { title: "Chronic kidney disease: assessment and management (NG203)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng203" }],
};

// ---------------------------------------------------------------- Case 13: Ankle Swelling and Missed Doses
const LERC_META = { title: "Lercanidipine versus other dihydropyridines: tolerability meta-analysis (Clin Ther 2009;31:1652–63)", source: "PubMed", url: "https://doi.org/10.1016/j.clinthera.2009.08.010" };
const O = "amlodipine-oedema-assessment";
const oedema: ClinicVisit = {
  pilot: pilotOf(
    decision(O, ["symptoms", "meds", "examination"], [
      opt("a", "Amlodipine oedema causing missed doses", "best", "Swelling in both ankles began after the dose rose to 10 mg, with no breathlessness, raised neck veins or calf pain. It is a dose-related side effect, and it is why he misses doses.", TX, "You change the treatment so he can take it."),
      opt("b", "Heart failure: start a loop diuretic", "unsafe", "His neck veins are not raised, his chest is clear and he is not breathless. A loop diuretic treats the wrong cause and adds harm.", TX, "A side effect is treated with another medicine."),
      opt("c", "Unclear: needs an echocardiogram first", "acceptable", "If heart failure were suspected, NICE starts with an NT-proBNP blood test, then echocardiography by its level. Here the timing, the symmetry and the normal examination already give the answer.", TX, "The change he needs is delayed."),
      opt("d", "Treatment failure: add a second medicine", "acceptable", "His readings are above target, but mainly because he misses doses. Adding a medicine without dealing with the swelling leaves the reason in place.", "NICE NG136 · supporting adherence", "He goes on missing doses."),
    ]),
    [
      { id: "symptoms", why: "Both ankles, since the dose went up, with no breathlessness or calf pain, fits a side effect of amlodipine." },
      { id: "meds", why: "The swelling began after amlodipine was increased from 5 mg to 10 mg." },
      { id: "examination", why: "Symmetrical pitting oedema with normal neck veins, a clear chest and soft calves makes heart failure and DVT unlikely." },
    ],
    "You correctly linked the swelling to the amlodipine and the missed doses to the swelling.",
    "Thank you for being straight with me about missing doses; that helps. The swelling is a known side effect of the higher dose of amlodipine. Your heart, kidneys and legs check out fine, so it is the tablet, not something more serious. Rather than add a water tablet, I’d like to change your treatment to something that will not do this, so you can take it every day. We will check your home readings in four weeks.",
  ),
  stages: [
    stage("ask", O, "Ask the patient", "He says his ankles have swollen and he does not always take it. What do you ask?", [
      q("o:when", "distractor", "When were you diagnosed?", "Background only.", { say: "Three years back." }),
      q("o:missed", "useful", "How often do you miss it?", "Useful. Three missed doses a week explains the readings, and he wants an alternative.", { action: "adherence", say: "Three days a week, maybe. I’d take something that didn’t do this.", after: "o:swelling" }),
      q("o:swelling", "key", "Tell me about the swelling", "This is the key question. Both ankles, since the dose increase, with no breathlessness or calf pain, fits amlodipine.", { action: "symptoms", say: "Both ankles, since the dose went up. Worse by evening. I’m not breathless and my calves don’t hurt. I skip it some days." }),
      q("o:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("o:work", "useful", "What is your day like at work?", "Useful. Standing all day makes the swelling worse.", { action: "lifestyle", say: "I’m on my feet all day in the warehouse. I’m not that careful with salt." }),
    ]),
    stage("medicines", O, "Check his medicines", "He is prescribed amlodipine 10 mg. What do you check?", [
      q("o:brand", "distractor", "Ask whether he wants a different brand", "A different brand of the same medicine will do the same.", { say: "Would that help? I doubt it." }),
      q("o:meds", "key", "Check the dose, when it changed and anything he buys", "This is the key check. The swelling began after the dose was doubled.", { action: "meds", result: "Amlodipine increased from 5 mg to 10 mg two months ago. He buys no anti-inflammatory painkillers." }),
      q("o:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before changing his treatment.", { action: "allergy", say: "No allergies." }),
      q("o:liquid", "distractor", "Ask whether he would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("o:formulary", "useful", "Check the local formulary for alternatives", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: an ACE inhibitor, an ARB and indapamide are listed alternatives. Check your own ICB formulary." }),
    ]),
    stage("readings", O, "Examine him", "Clinic BP is 152/92. What do you check?", [
      q("o:repeat", "distractor", "Repeat the clinic reading until it settles", "Repeating until the number falls is not a valid measurement.", { result: "Third clinic reading: 150/90 mmHg." }),
      q("o:exam", "key", "Examine his legs, neck veins, chest and calves", "This is the key check. Symmetrical swelling with normal neck veins, a clear chest and soft calves makes heart failure and DVT unlikely.", { action: "examination", result: "Pitting oedema to mid-shin on both sides. Neck veins not raised. Chest clear. Calves soft. Standing 148/90 mmHg." }),
      q("o:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("o:home", "useful", "Review his home readings", "Useful. Above target, but taken while he misses doses.", { action: "home", result: "Home readings average 146/88 mmHg, with missed doses." }),
    ]),
    stage("results", O, "Check results and history", "Before you close, what else do you need to see?", [
      q("o:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("o:alternatives", "useful", "Look up which alternatives cause less ankle swelling", "Useful. NICE: if a calcium channel blocker is not tolerated because of oedema, offer a thiazide-like diuretic. In a meta-analysis of eight trials, lercanidipine caused less ankle swelling than amlodipine, felodipine or nifedipine, with similar blood pressure lowering.", { result: "Options found: a lower amlodipine dose with an ACE inhibitor or ARB; a thiazide-like diuretic; or a switch to lercanidipine. The formulary lists all three.", ref: LERC_META }),
      q("o:bloods", "key", "Check kidney function, electrolytes and urine", "This is the key check. Normal results rule out a kidney cause and leave the alternatives open.", { action: "bloods", result: "eGFR 78, potassium 4.3, sodium 139 mmol/L. Urine ACR normal." }),
      q("o:ddimer", "distractor", "Request a D-dimer", "Nothing suggests a DVT.", { result: "Not requested: both legs are affected and the calves are soft." }),
      q("o:history", "useful", "Review his other conditions", "Useful. Nothing else explains the swelling.", { action: "history", result: "No heart failure, kidney disease or liver disease." }),
    ]),
  ],
  record: {
    appointment: { time: "12:20", reason: "Ankle swelling" },
    problems: ["Hypertension"], medicines: [{ name: "Amlodipine 10 mg tablets", directions: "One daily" }], medicinesNote: "Prescribed items only.",
    results: [{ when: "Six months ago", text: "eGFR 80, potassium 4.2 mmol/L" }],
    letters: doc("change", "Medication change summary", "F. Sample, Clinical Pharmacist", "Hypertension clinic", PRACTICE, "Two months ago", ["Hypertension above target"], ["Clinic blood pressure 156/94 mmHg"], ["Amlodipine increased from 5 mg to 10 mg daily"], ["Review blood pressure in two months."]),
    observations: [{ when: "Two months ago", text: "Clinic BP 156/94 mmHg" }],
  },
  observations: { bp: { systolic: 152, diastolic: 92, heartRate: 72, recorded: "Reading taken by the healthcare assistant today: 152/92 mmHg, seated.", arm: "His upper arm measures 31 cm round.", positions: positions("his"), cuffs: cuffs("standard") }, body: { weightKg: 88, heightM: 1.78 } },
  cues: [{ id: "missed", raisedBy: "o:swelling", followUp: "o:missed", missed: "The patient said he skips his tablet some days. You moved on without exploring it.", practise: "Thank him for saying so, ask how often and why, and agree a plan he can keep to." }],
  plan: [
    plan("reassure", "Reassure him that the swelling will settle", "weak", "Dose-related amlodipine oedema does not usually settle while the dose stays the same."),
    plan("change", "Lower the amlodipine and add an ACE inhibitor or ARB, or switch", "right", "A lower dose with an ACE inhibitor or ARB, a thiazide-like diuretic (NICE NG136), or a switch to lercanidipine, which caused less ankle swelling in trials, controls his blood pressure without the swelling."),
    plan("furosemide", "Add furosemide for the swelling", "unsafe", "A loop diuretic does not treat amlodipine oedema and adds risk."),
    plan("review", "Review home blood pressure in four weeks", "right", "A change of treatment is reviewed at about four weeks.", true),
    plan("agree", "Agree the new plan with him so he can take it every day", "right", "He has said he will take something he can tolerate."),
    plan("regardless", "Tell him to take it every day regardless", "unsafe", "It ignores the side effect, and he will go on missing doses."),
    plan("bloods", "Check U&Es after starting an ACE inhibitor or diuretic", "right", "Kidney function and electrolytes are checked after starting either.", true),
    plan("echo", "Arrange an echocardiogram first", "weak", "Nothing on examination suggests heart failure, and it delays the change."),
  ],
  safetyNet: [net.vague, plan("urgent", "Breathless, or one leg swollen and painful: seek urgent help", "right", "These would suggest heart failure or a DVT instead of a side effect."), plan("settle", "Swelling not settling in four weeks: tell us", "right", "It should improve once the amlodipine is reduced."), net.none, plan("dizzy", "Dizzy or light-headed on the new tablet: contact us", "right", "It could mean his blood pressure is running too low.")],
  rubric: { concerns: { full: ["o:missed"], partial: ["o:swelling"] }, serious: { full: ["o:exam"], partial: ["o:swelling"] }, history: ["o:meds", "o:allergy", "o:history"] },
  learnMore: [NG136, BHF_HOME, LERC_META],
};


// ---------------------------------------------------------------- Case 14: Albuminuria Changes the Context
const B = "albuminuric-ckd-assessment";
const CKD = "NICE NG203 · chronic kidney disease: blood pressure control";
const albuminuricCkd: ClinicVisit = {
  pilot: pilotOf(
    decision(B, ["meds", "home", "bloods"], [
      opt("a", "Above target with heavy albuminuria: ACE inhibitor priority", "best", "An ACR of 70 or more with diabetes and CKD makes an ACE inhibitor or ARB the priority and lowers the clinic target to below 130/80. He is above target and has never had either.", CKD, "You add the medicine that protects his kidneys."),
      opt("b", "Above target: increase the amlodipine", "unsafe", "More amlodipine lowers the number but does nothing for the albuminuria. He would miss the treatment that slows kidney damage.", CKD, "His kidneys go unprotected."),
      opt("c", "Kidney disease: refer and leave treatment unchanged", "acceptable", "Referral may be reasonable, but starting an ACE inhibitor or ARB is done in primary care and should not wait for a clinic appointment.", CKD, "Kidney protection is delayed."),
      opt("d", "Above target: add a diuretic", "acceptable", "A diuretic would lower his blood pressure, but with albuminuria this heavy an ACE inhibitor or ARB comes first.", CKD, "The priority medicine is passed over."),
    ]),
    [
      { id: "meds", why: "He takes amlodipine only and has never had an ACE inhibitor or ARB." },
      { id: "home", why: "A home average of 146/88 confirms he is above target." },
      { id: "bloods", why: "A confirmed ACR of 85 with diabetes and CKD lowers the target and makes an ACE inhibitor or ARB the priority." },
    ],
    "You correctly saw that heavy albuminuria makes an ACE inhibitor or ARB the priority and lowers the target.",
    "The protein in your urine tells us your kidneys are under strain, but it does not mean they are failing. It does change the plan: a tablet called an ACE inhibitor protects the kidneys as well as lowering blood pressure, so that is the one to add, and we aim lower than usual, below 130 over 80. I’ll check a blood test a week or two after you start, which is routine. If you are ever being sick or not drinking, pause it and call us.",
  ),
  stages: [
    stage("ask", B, "Ask the patient", "He asks whether protein in his urine changes his treatment. What do you ask?", [
      q("b:job", "distractor", "What do you do for work?", "Background. It does not change the treatment.", { say: "I drive a delivery van." }),
      q("b:kidneys", "useful", "What have you been told about your kidneys?", "Useful. He fears dialysis and needs a clear explanation.", { say: "Only that there’s protein. My uncle ended up on dialysis. Is that where I’m heading?", after: "b:adherence" }),
      q("b:adherence", "key", "In the past week, have you missed any of your tablets?", "This is the key question. Asking about a set period, without blame, gets an honest answer. He misses none, so his readings reflect treatment, and he has asked about his kidneys.", { action: "adherence", say: "Every day, the amlodipine and the metformin. Are my kidneys failing?" }),
      q("b:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("b:symptoms", "useful", "Any swelling, breathlessness, dizziness or trouble passing urine?", "Useful. No symptoms.", { action: "symptoms", say: "No swelling, no breathlessness, nothing wrong with my waterworks. I’m not dizzy." }),
      q("b:lifestyle", "useful", "Tell me about smoking, salt and exercise", "Useful. Salt from processed food is something he can change.", { action: "lifestyle", say: "I gave up smoking. I eat a lot of ready meals and I don’t exercise much." }),
    ]),
    stage("medicines", B, "Check his medicines", "He is prescribed amlodipine 5 mg. What do you check?", [
      q("b:brand", "distractor", "Ask whether he wants a different brand", "Brand is not the question.", { say: "I don’t mind which make." }),
      q("b:meds", "key", "Check what he takes and whether he has ever had an ACE inhibitor or ARB", "This is the key check. He has never had the medicine that protects the kidneys.", { action: "meds", result: "Amlodipine 5 mg daily and metformin. He has never had an ACE inhibitor or ARB. He buys no anti-inflammatory painkillers." }),
      q("b:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a new medicine.", { action: "allergy", say: "No allergies." }),
      q("b:liquid", "distractor", "Ask whether he would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("b:formulary", "useful", "Check the local formulary for CKD with albuminuria", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: ramipril and losartan are listed for CKD with albuminuria. Check your own ICB formulary." }),
    ]),
    stage("readings", B, "Check his readings", "Clinic BP is 154/92. What do you look at?", [
      q("b:repeat", "distractor", "Repeat the clinic reading until it settles", "Repeating until the number falls is not a valid measurement.", { result: "Third clinic reading: 152/90 mmHg." }),
      q("b:home", "key", "Review his home readings", "This is the key check. His home average confirms he is above target.", { action: "home", result: "Home readings average 146/88 mmHg." }),
      q("b:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("b:exam", "useful", "Check his ankles, pulse and standing blood pressure", "Useful. No oedema and no postural drop.", { action: "examination", result: "No oedema. Standing 150/90 mmHg. Pulse 76, regular." }),
    ]),
    stage("results", B, "Check results and history", "Before you close, what else do you need to see?", [
      q("b:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("b:bloods", "key", "Check his urine ACR, kidney function and potassium", "This is the key check. With diabetes, an ACR of 3 or more already calls for an ACE inhibitor or ARB; 70 or more also lowers the target to below 130/80.", { action: "bloods", result: "Urine ACR 85 mg/mmol, confirmed on a second sample. eGFR 48, creatinine 126 µmol/L. Potassium 4.4, sodium 138 mmol/L." }),
      q("b:biopsy", "distractor", "Request a kidney biopsy", "That is a specialist decision, and nothing here calls for it.", { result: "Not requested." }),
      q("b:history", "useful", "Review his other conditions", "Useful. Diabetes with CKD is why the albuminuria matters so much. NICE (2026) also offers an SGLT2 inhibitor once the ACE inhibitor or ARB dose is optimised.", { action: "history", result: "Type 2 diabetes for 8 years, on metformin. CKD stage 3a. No visible blood in the urine." }),
    ]),
  ],
  record: {
    appointment: { time: "14:40", reason: "Protein in urine: treatment review" },
    problems: ["Hypertension", "Type 2 diabetes", "CKD stage 3a"],
    medicines: [{ name: "Amlodipine 5 mg tablets", directions: "One daily" }, { name: "Metformin 500 mg tablets", directions: "One twice daily" }],
    medicinesNote: "Prescribed items only.",
    results: [{ when: "Three months ago", text: "eGFR 50, urine ACR 78 mg/mmol" }],
    letters: doc("diabetes", "Diabetes annual review summary", "D. Sample, Practice Nurse", "Diabetes clinic", PRACTICE, "Three months ago", ["Type 2 diabetes", "CKD stage 3a", "Hypertension"], ["Clinic blood pressure 150/90 mmHg", "Foot check normal"], ["eGFR 50", "Urine ACR 78 mg/mmol"], ["Repeat the urine ACR.", "Blood pressure review with the prescriber."]),
    observations: [{ when: "Three months ago", text: "Clinic BP 150/90 mmHg" }],
  },
  observations: { bp: { systolic: 154, diastolic: 92, heartRate: 76, recorded: "Reading taken by the healthcare assistant today: 154/92 mmHg, seated.", arm: "His upper arm measures 33 cm round.", positions: positions("his"), cuffs: cuffs("large") }, body: { weightKg: 92, heightM: 1.74 } },
  cues: [{ id: "kidneys", raisedBy: "b:adherence", followUp: "b:kidneys", missed: "The patient asked whether his kidneys are failing. You moved on without exploring his worry.", practise: "Ask what he has been told and what he fears, then explain what the result means for him." }],
  plan: [
    plan("six-months", "Recheck in six months", "weak", "Too slow: he is above target with heavy albuminuria."),
    plan("acei", "Offer an ACE inhibitor or ARB", "right", "With an ACR of 70 or more, it protects his kidneys as well as lowering blood pressure."),
    plan("amlodipine", "Increase the amlodipine and leave it there", "unsafe", "It ignores the albuminuria, so kidney damage continues."),
    plan("bloods", "Check U&Es one to two weeks after starting", "right", "Kidney function and potassium are checked after starting and after each dose increase.", true),
    plan("target", "Aim for a clinic blood pressure below 130/80", "right", "That is the target when the ACR is 70 or more."),
    plan("no-bloods", "Start an ACE inhibitor with no blood test until the annual review", "unsafe", "A rise in creatinine or potassium would go unnoticed."),
    plan("home", "Recheck home blood pressure in four weeks", "right", "It shows whether the new medicine has brought him to target.", true),
    plan("diuretic", "Add indapamide to reach the target", "weak", "It lowers blood pressure but is not the priority medicine for albuminuria."),
  ],
  safetyNet: [net.vague, net.sick, net.lips, net.none, plan("dizzy", "Dizzy or faint on the new tablet: contact us", "right", "It could mean his blood pressure is running too low.")],
  rubric: { concerns: { full: ["b:kidneys"], partial: ["b:adherence"] }, serious: { full: ["b:symptoms"], partial: ["b:exam"] }, history: ["b:meds", "b:allergy", "b:history"] },
  learnMore: [NG136, { title: "Chronic kidney disease: assessment and management (NG203)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng203" }],
};

// ---------------------------------------------------------------- Case 15: Preferred Product, No National Supply
const U = "supply-shortage-assessment";
const SPS = "Specialist Pharmacy Service · managing medicines shortages";
const supplyShortage: ClinicVisit = {
  pilot: pilotOf(
    decision(U, ["adherence", "supply", "home"], [
      opt("a", "Controlled, but supply needs resolving before doses run out", "best", "His home readings are on target, so this is not a blood pressure problem. His exact product is unavailable nationally and he has three doses left, so a verified alternative is needed today.", SPS, "You arrange a suitable alternative before he runs out."),
      opt("b", "Any diuretic is equivalent: substitute freely", "unsafe", "Modified-release and standard-release indapamide are not interchangeable without a prescriber’s decision, and no Serious Shortage Protocol applies.", SPS, "He is given an unverified substitute."),
      opt("c", "Not urgent: he can try other pharmacies", "acceptable", "That helps with a local shortage. This one is national, and with three doses left he would run out while looking.", SPS, "He runs out while searching."),
      opt("d", "Safe to stop until supply returns", "unsafe", "His blood pressure is controlled because he takes it. Stopping with no date for resupply leaves his hypertension untreated.", SPS, "His blood pressure rises untreated."),
    ]),
    [
      { id: "adherence", why: "Three doses left and he has never missed one, so there are only days to sort this out." },
      { id: "supply", why: "The exact product is unavailable nationally with no local stock, so trying other pharmacies will not solve it." },
      { id: "home", why: "A home average of 128/78 shows his blood pressure is controlled on this treatment." },
    ],
    "You correctly saw a supply problem to resolve today, not a blood pressure problem.",
    "Your blood pressure is well controlled, so the only problem is the supply. Your exact tablet is out of stock across the country, and it is not safe to swap it for any water tablet or to stop. I’ll prescribe a suitable alternative today so you do not miss a dose, and explain how it differs. We will check your blood pressure and a blood test in about four weeks. If the pharmacy cannot supply it, ring us the same day.",
  ),
  stages: [
    stage("ask", U, "Ask the patient", "He says the pharmacy cannot get his tablet. What do you ask?", [
      q("u:job", "distractor", "What do you do for work?", "Background. It does not solve the supply problem.", { say: "I’m retired now." }),
      q("u:worry", "useful", "What worries you about running out?", "Useful. His worry is reasonable, and he needs a clear plan today.", { say: "My dad had a stroke after he stopped his. I’ve not missed one in six years.", after: "u:doses" }),
      q("u:doses", "key", "How many tablets do you have left?", "This is the key question. Three doses means this has to be sorted within days.", { action: "adherence", say: "Three. I’ve never missed a dose and I’m worried about running out." }),
      q("u:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("u:symptoms", "useful", "Any dizziness, cramps or gout?", "Useful. He tolerates indapamide well.", { action: "symptoms", say: "I feel well. No dizziness, no cramps, no gout." }),
      q("u:lifestyle", "useful", "Tell me about exercise and alcohol", "Useful, though it does not change today’s plan.", { action: "lifestyle", say: "I keep active and I hardly drink." }),
    ]),
    stage("medicines", U, "Check the medicine and its supply", "His usual product is out of stock. What do you check?", [
      q("u:eke", "distractor", "Suggest he takes one every other day to make them last", "Halving the dose is a change of treatment, not a supply plan.", { say: "Would that be all right? Nobody’s told me to." }),
      q("u:meds", "useful", "Confirm the exact product and formulation he takes", "Useful. The formulation is what makes substitution less than simple.", { action: "meds", result: "Indapamide 1.5 mg modified-release, one each morning. Nothing else." }),
      q("u:supply", "key", "Check the stock bulletin: which product, national or local, and how long", "This is the key check. A national shortage means other pharmacies will not have it either.", { action: "supply", result: "Training bulletin: indapamide 1.5 mg modified-release is unavailable nationally, with no local stock. He has three doses left." }),
      q("u:online", "distractor", "Suggest he buys it online", "Unregulated online supply is not a safe answer.", { say: "Is that safe? I wouldn’t know where to look." }),
      q("u:ssp", "useful", "Check whether a Serious Shortage Protocol applies", "Useful. Without one, a pharmacist cannot yet substitute and a new prescription is needed. The government plans to allow a different strength or formulation in some cases, once Parliament approves.", { action: "ssp", result: "No Serious Shortage Protocol applies in this scenario, so a pharmacist cannot substitute without a new prescription." }),
      q("u:alternative", "useful", "Review the licensed alternatives and whether they are equivalent", "Useful. The alternative has to be a prescriber’s decision, not an assumption.", { action: "alternative", result: "A different modified-release product may be available. Standard-release 2.5 mg is not interchangeable with modified-release 1.5 mg without a prescriber’s decision." }),
      q("u:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a change.", { action: "allergy", say: "No allergies." }),
      q("u:formulary", "useful", "Check the local formulary", "Useful. It shows which alternatives are supported locally.", { action: "formulary", result: "Illustrative formulary: indapamide standard-release and modified-release are both listed. Check your own ICB formulary." }),
    ]),
    stage("readings", U, "Check his readings", "Clinic BP is 136/82. What do you look at?", [
      q("u:repeat", "distractor", "Repeat the clinic reading", "It tells you nothing new.", { result: "Third clinic reading: 134/80 mmHg." }),
      q("u:home", "key", "Review his home readings", "This is the key check. He is controlled on this treatment, so the aim is to keep it going.", { action: "home", result: "Home readings average 128/78 mmHg." }),
      q("u:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("u:exam", "useful", "Check his standing blood pressure", "Useful. No postural drop.", { action: "examination", result: "Clinic BP 136/82 mmHg. No postural drop." }),
    ]),
    stage("results", U, "Check results and history", "Before you close, what else do you need to see?", [
      q("u:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("u:bloods", "key", "Check his kidney function and electrolytes", "This is the key check. Normal results are the baseline to compare against after a switch.", { action: "bloods", result: "eGFR 70, potassium 4.1, sodium 138 mmol/L, two months ago." }),
      q("u:echo", "distractor", "Request an echocardiogram", "Not indicated.", { result: "Not requested: he has no symptoms or signs of heart disease." }),
      q("u:history", "useful", "Review his other conditions", "Useful. Nothing limits the choice of alternative.", { action: "history", result: "Hypertension for six years. No diabetes, gout or kidney disease." }),
    ]),
  ],
  record: {
    appointment: { time: "09:10", reason: "Medicine out of stock" },
    problems: ["Hypertension"], medicines: [{ name: "Indapamide 1.5 mg modified-release tablets", directions: "One each morning" }], medicinesNote: "Prescribed items only.",
    results: [{ when: "Two months ago", text: "eGFR 70, potassium 4.1, sodium 138 mmol/L" }],
    letters: doc("supply", "Pharmacy supply message", "C. Sample, Pharmacist", "Dispensary", PHARMACY, "Yesterday", ["Hypertension, on indapamide 1.5 mg modified-release"], ["Repeat prescription presented; item could not be supplied"], ["He has three tablets left"], ["Please review and advise on his prescription."]),
    observations: [{ when: "Two months ago", text: "Clinic BP 134/80 mmHg" }],
  },
  observations: { bp: { systolic: 136, diastolic: 82, heartRate: 68, recorded: "Reading taken by the healthcare assistant today: 136/82 mmHg, seated.", arm: "His upper arm measures 30 cm round.", positions: positions("his"), cuffs: cuffs("standard") }, body: { weightKg: 80, heightM: 1.76 } },
  cues: [{ id: "worry", raisedBy: "u:doses", followUp: "u:worry", missed: "The patient said he is worried about running out. You moved on without exploring it.", practise: "Ask what worries him and tell him plainly what will happen before his tablets run out." }],
  plan: [
    plan("other-pharmacies", "Ask him to try other pharmacies and come back", "weak", "The shortage is national, so he would run out while looking."),
    plan("alternative", "Prescribe a suitable licensed alternative today", "right", "He has three doses left and no Serious Shortage Protocol applies, so he needs a new prescription."),
    plan("stop", "Tell him to stop until supply returns", "unsafe", "His blood pressure would rise with no date for resupply."),
    plan("bp", "Recheck blood pressure in four weeks", "right", "A different formulation may not control his blood pressure in the same way.", true),
    plan("explain", "Tell him what has changed and why", "right", "He needs to know the new product is different and why it was chosen."),
    plan("reissue", "Reissue the unavailable product and leave it", "unsafe", "The prescription cannot be filled, so he would run out."),
    plan("bloods", "Recheck U&Es about four weeks after the switch", "right", "Sodium and potassium are checked after a change of diuretic.", true),
    plan("wait", "Wait to see whether stock returns this week", "weak", "There is no date for resupply and he has three doses left."),
  ],
  safetyNet: [net.vague, plan("supply", "If the pharmacy cannot supply the new item: contact us the same day", "right", "He must not run out while it is sorted."), plan("effects", "Dizzy, cramps or passing much more urine: tell us", "right", "These would suggest the new product is acting differently."), net.none, plan("both", "Do not take the old and new tablets together", "right", "Taking both would double his dose.")],
  rubric: { concerns: { full: ["u:worry"], partial: ["u:doses"] }, serious: { full: ["u:symptoms"], partial: ["u:exam"] }, history: ["u:meds", "u:allergy", "u:history"] },
  learnMore: [NG136, { title: "Medicines Supply Tool and shortage guidance", source: "Specialist Pharmacy Service", url: "https://www.sps.nhs.uk/home/tools/medicines-supply-tool/" }],
};

// ---------------------------------------------------------------- Case 16: 26 Weeks: BP and Maternal Red Flags
const E = "pregnancy-26-assessment";
const PET = "NICE NG133 · pre-eclampsia";
const pregnancy26: ClinicVisit = {
  pilot: pilotOf(
    decision(E, ["symptoms", "examination", "bloods"], [
      opt("a", "Pre-eclampsia with severe features: emergency", "best", "New hypertension of 160/110 or more after 20 weeks with proteinuria, headache, visual disturbance, epigastric pain, low platelets and raised ALT is pre-eclampsia with severe features. She needs obstetric assessment now.", PET, "You arrange emergency obstetric admission."),
      opt("b", "Migraine: treat the headache", "unsafe", "A headache with flashing lights at 26 weeks, a blood pressure of 164/112 and protein in the urine is pre-eclampsia until proved otherwise.", PET, "Mother and baby are put at risk."),
      opt("c", "Gestational hypertension: day unit this week", "acceptable", "It is hypertension in pregnancy, but proteinuria, symptoms and abnormal bloods make it pre-eclampsia with severe features. It cannot wait for a day-unit appointment.", PET, "A dangerous delay."),
      opt("d", "Chronic hypertension: start treatment in primary care", "unsafe", "Her booking blood pressure was normal, so this is new. Treating it as chronic hypertension in primary care delays emergency care.", PET, "Emergency care is delayed."),
    ]),
    [
      { id: "symptoms", why: "Severe headache, flashing lights, pain under the ribs, vomiting and reduced movements are features of severe pre-eclampsia." },
      { id: "examination", why: "A blood pressure of 164/112, repeated at 162/110, with protein 2+ and brisk reflexes, needs same-day obstetric assessment." },
      { id: "bloods", why: "Platelets of 95 and an ALT of 82 show the liver and blood are affected." },
    ],
    "You correctly recognised pre-eclampsia with severe features as an emergency.",
    "I’m worried that your blood pressure, the protein in your urine and your symptoms together mean a condition called pre-eclampsia, and it needs treating in hospital today. I’m ringing the maternity unit now and arranging an ambulance, and I’ll stay with you until it comes. They will look after you and check the baby straight away. You have done exactly the right thing by coming in.",
  ),
  stages: [
    stage("ask", E, "Ask the patient", "She is 26 weeks pregnant with a headache and flashing lights. What do you ask?", [
      q("e:job", "distractor", "What do you do for work?", "Not now. This is an emergency.", { say: "I work in a nursery." }),
      q("e:movements", "useful", "Tell me about the baby’s movements", "Useful. Reduced movements make this more urgent, and the obstetric team does not yet know.", { action: "pregnancy", say: "Much quieter than usual since this morning. I’m 26 weeks. Nobody at the hospital knows yet.", after: "e:symptoms" }),
      q("e:symptoms", "key", "Tell me about the headache and anything else you have noticed", "This is the key question. Headache, visual disturbance, pain under the ribs and vomiting are features of severe pre-eclampsia.", { action: "symptoms", say: "A terrible headache since yesterday, flashing lights and a pain under my ribs. I’ve been sick once. And the baby’s moved less today." }),
      q("e:diet", "distractor", "Ask about her diet and exercise", "Not today. This is an emergency; lifestyle advice waits.", { action: "lifestyle", say: "Is that important right now?" }),
      q("e:fear", "useful", "You look frightened. What are you most worried about?", "Useful. She needs to know what happens next and why.", { action: "adherence", say: "Is my baby all right? What happens now?" }),
      q("e:history", "useful", "Is this your first pregnancy? Any blood pressure or kidney problems before?", "Useful. A first pregnancy with no previous hypertension makes this new.", { action: "history", say: "My first. I’ve never had high blood pressure or anything wrong with my kidneys." }),
    ]),
    stage("medicines", E, "Check what she takes", "Her record shows no repeat medicines. What do you check?", [
      q("e:pharmacy", "distractor", "Ask which pharmacy she uses", "Not now. Every minute matters and this changes nothing.", { say: "Does that matter?" }),
      q("e:meds", "key", "Are you taking any medicines, or anything you buy?", "This is the key question. She takes nothing that would explain this or need stopping.", { action: "meds", say: "Only pregnancy vitamins. Paracetamol didn’t touch the headache." }),
      q("e:allergy", "useful", "Any allergies? Do you have asthma?", "Useful. The obstetric team will need this to choose treatment.", { action: "allergy", say: "No allergies, and no asthma." }),
      q("e:vitamins", "distractor", "Ask which pregnancy vitamins she takes", "It will not change what happens now.", { say: "Just the ordinary ones." }),
      q("e:pathway", "useful", "Check the local pathway for severe hypertension in pregnancy", "Useful. It tells you where to send her.", { action: "formulary", result: "Illustrative local pathway: 160/110 or more in pregnancy, or pre-eclampsia with symptoms, goes to the obstetric unit the same day. Check your own ICB pathway." }),
    ]),
    stage("readings", E, "Examine her", "The first reading was 164/112. What do you do?", [
      q("e:rest", "distractor", "Ask her to rest for 30 minutes and recheck", "Waiting delays an emergency.", { result: "Not done: she needs assessment now." }),
      q("e:exam", "key", "Repeat her blood pressure, dip her urine and examine her", "This is the key check. Severe hypertension with protein and these signs needs same-day obstetric assessment.", { action: "examination", result: "BP 164/112, repeat 162/110 mmHg. Urine protein 2+. Tender under the ribs, brisk reflexes, swollen face and hands." }),
      q("e:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("e:booking", "useful", "Look at her booking blood pressure", "Useful. A normal booking reading makes this new hypertension.", { action: "home", result: "Booking BP was 112/70 mmHg." }),
    ]),
    stage("results", E, "Check results and who knows", "Before you close, what else do you need?", [
      q("e:wait", "distractor", "Wait for every blood result before deciding", "Do not wait. Her symptoms and blood pressure already mean she needs hospital now.", { result: "Further results would take hours to come back." }),
      q("e:bloods", "key", "Check the blood results already available", "This is the key check. Low platelets and a raised ALT show severe features.", { action: "bloods", result: "Platelets 95 ×10⁹/L, ALT 82, creatinine 105 µmol/L." }),
      q("e:protein", "useful", "Check her urine protein result", "Useful. It confirms significant proteinuria.", { action: "protein", result: "Urine protein:creatinine ratio 42 mg/mmol." }),
      q("e:obstetric", "useful", "Confirm her gestation and whether the obstetric team knows", "Useful. Nobody has contacted them yet, so that is your next action.", { action: "obstetric", result: "26 weeks. Reduced fetal movements. The obstetric team has not been contacted." }),
      q("e:ct", "distractor", "Request a CT head", "She needs obstetric assessment, not imaging arranged from primary care.", { result: "Not requested." }),
    ]),
  ],
  record: {
    appointment: { time: "15:10", reason: "Urgent: pregnant with a headache" },
    problems: ["Pregnant: 26 weeks (first pregnancy)"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "At booking", text: "Urine: no protein" }],
    letters: [{
      id: "booking", title: "Antenatal booking summary",
      from: "C. Sample, Community Midwife", department: "Maternity Services",
      address: ["Northfield General Hospital (fictional)", "1 Example Road, Northfield NF1 0AA"],
      date: "At 10 weeks", to: "The GP, Riverside Medical Practice (fictional)",
      diagnoses: ["First pregnancy; low risk at booking"],
      examination: ["Booking BP 112/70 mmHg", "BMI 24"],
      results: ["Booking bloods normal", "Urine: no protein"],
      recommendations: ["Routine antenatal care.", "Contact the maternity unit with headache, visual disturbance, swelling or reduced movements."],
    }],
    observations: [{ when: "At booking", text: "BP 112/70 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 112, heartRate: 92, recorded: "Reading taken by the nurse today: 164/112 mmHg, seated.", arm: "Her upper arm measures 28 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 72, heightM: 1.66 } },
  cues: [{ id: "movements", raisedBy: "e:symptoms", followUp: "e:movements", missed: "The patient said the baby has moved less today. You moved on without exploring it.", practise: "Ask about fetal movements and tell the obstetric team at once." }],
  plan: [
    plan("day-unit", "Book the antenatal day unit this week", "weak", "Severe features cannot wait for an appointment."),
    plan("call", "Speak to the obstetric team now", "right", "She needs same-day assessment and they need to expect her."),
    plan("migraine", "Treat it as a migraine and review in a week", "unsafe", "This is pre-eclampsia with severe features; delay risks eclampsia and harm to the baby."),
    plan("ambulance", "Arrange ambulance transfer to the obstetric unit", "right", "She is not safe to travel by herself."),
    plan("stay", "Stay with her and repeat her blood pressure while she waits", "right", "She could deteriorate quickly.", true),
    plan("own-way", "Ask her to make her own way in when she can", "unsafe", "She could fit or deteriorate on the way."),
    plan("movements", "Report the baby’s movements to the obstetric team", "right", "Reduced movements change how urgently the baby is assessed.", true),
    plan("handover", "Send her blood pressure, urine result and symptoms with her", "right", "A clear handover avoids delay on arrival."),
  ],
  safetyNet: [net.vague, plan("fit", "A fit, or she becomes drowsy: call 999 at once", "right", "These would mean eclampsia."), plan("bleed", "Bleeding or severe tummy pain: tell us at once", "right", "These could mean placental abruption."), net.none, plan("wait", "Do not drive or go home; wait here with us", "right", "She needs to be watched until the ambulance arrives.")],
  rubric: { concerns: { full: ["e:fear"], partial: ["e:movements"] }, serious: { full: ["e:symptoms"], partial: ["e:exam", "e:movements"] }, history: ["e:meds", "e:allergy", "e:history"] },
  learnMore: [{ title: "Hypertension in pregnancy: diagnosis and management (NG133)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng133" }, { title: "Pre-eclampsia", source: "NHS", url: "https://www.nhs.uk/conditions/pre-eclampsia/" }],
};


// ---------------------------------------------------------------- Case 17: Dysphagia: Can We Crush This?
const H = "carehome-dysphagia-assessment";
const SWALLOW = "Specialist Pharmacy Service · medicines and swallowing difficulties";
const dysphagia: ClinicVisit = {
  pilot: pilotOf(
    decision(H, ["symptoms", "smPC", "examination"], [
      opt("a", "Over-treated with an unsafe swallow: review need first", "best", "She drops to 98/60 on standing and has fallen twice, so she may not need all her blood pressure medicines. That question comes before how to give them, and her modified-release tablet must not be crushed.", POSTURAL, "You review the need, then the formulation."),
      opt("b", "Swallowing problem: crush her tablets into food", "unsafe", "Crushing a modified-release tablet releases the whole dose at once, and she is already falling from low standing blood pressure.", SWALLOW, "A crushed modified-release dose and another fall."),
      opt("c", "Swallowing problem: needs liquid versions of everything", "acceptable", "Liquids may help, but thin liquids are unsafe for her, and it skips the question of whether she still needs each medicine.", SWALLOW, "She stays on treatment that is making her fall."),
      opt("d", "Controlled: keep treatment, change the formulation only", "acceptable", "Her seated reading looks controlled, but the standing reading and the falls show she is over-treated.", POSTURAL, "The cause of her falls is left in place."),
    ]),
    [
      { id: "symptoms", why: "Dizziness on standing, two falls and coughing with tablets show both problems: too much treatment and an unsafe swallow." },
      { id: "smPC", why: "A modified-release tablet must not be crushed; doing so releases the whole dose at once." },
      { id: "examination", why: "A fall from 128/72 to 98/60 on standing with dizziness means she is over-treated." },
    ],
    "You correctly asked whether she still needs each medicine before deciding how to give it.",
    "Before we work out how to give your tablets, I want to check you still need them all. Your blood pressure drops a lot when you stand, which is why you are dizzy and falling, so I think you are on too much. One of your tablets must not be crushed, and thin liquids are not safe for you. So I’ll review your blood pressure tablets with the pharmacist and your speech therapist, and anything you carry on with will be in a form that suits your swallowing. Nothing will be hidden in your food; you will always be asked.",
  ),
  stages: [
    stage("ask", H, "Ask the patient", "She asks whether staff can crush her tablets. What do you ask?", [
      q("h:job", "distractor", "What did you do before you retired?", "Background. It does not answer today’s question.", { say: "I was a seamstress." }),
      q("h:wishes", "useful", "What would you like to happen with your tablets?", "Useful. She has capacity and wants to be asked; nothing may be given covertly.", { action: "capacity", say: "I want to be asked. I don’t want things hidden in my food.", after: "h:symptoms" }),
      q("h:symptoms", "key", "How have you been since the stroke?", "This is the key question. Dizziness and falls point to too much treatment; coughing with tablets shows the swallow is unsafe.", { action: "symptoms", say: "I go dizzy when I stand and I’ve fallen twice. Tablets make me cough with water. I don’t want anything done behind my back." }),
      q("h:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Well enough." }),
      q("h:swallow", "useful", "What has the speech and language therapist advised?", "Useful. Thin liquids are unsafe, which rules out ordinary liquid medicines taken with water.", { action: "salt", say: "Thickened drinks only. No thin liquids. Soft food, with someone watching." }),
      q("h:meals", "useful", "How are you managing with meals and drinks?", "Useful. It shows what consistency she can take safely.", { action: "lifestyle", say: "Soft food with a carer. I drink the thickened stuff." }),
      q("h:staff", "useful", "Ask the staff how her tablets are given at the moment", "Useful. Doses are not being taken reliably, so the chart does not show what she actually receives.", { action: "adherence", result: "Staff give her medicines with water. She coughs, so doses are not always taken." }),
    ]),
    stage("medicines", H, "Check her medicines", "She is prescribed several tablets. What do you check?", [
      q("h:brand", "distractor", "Ask whether she prefers a particular brand", "Brand is not the question.", { say: "I wouldn’t know one from another." }),
      q("h:meds", "useful", "Go through each medicine and its formulation", "Useful. One of them is modified-release.", { action: "meds", result: "Indapamide 1.5 mg modified-release tablet, amlodipine and her other medicines. Nothing bought over the counter." }),
      q("h:crush", "key", "Check whether each tablet can be crushed", "This is the key check. A modified-release tablet must never be crushed on assumption.", { action: "smPC", result: "The modified-release tablet must not be crushed. Any other change needs product-specific evidence and a prescriber’s instruction." }),
      q("h:water", "distractor", "Suggest liquid medicines taken with a glass of water", "Thin liquids are unsafe for her. The swallowing advice applies to medicines too.", { result: "Not safe: she is on thickened fluids only." }),
      q("h:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before changing formulations.", { action: "allergy", say: "None that I know of." }),
      q("h:formulary", "useful", "Check the local guidance on medicines and swallowing difficulty", "Useful. It puts the review of need before the choice of formulation.", { action: "formulary", result: "Illustrative local guidance: review the need for each medicine first, then choose a licensed formulation that fits the swallowing advice. Check your own ICB guidance." }),
      q("h:mar", "useful", "Look at her medicines chart and care plan", "Useful. The chart still says tablets with water and no plan has been agreed.", { action: "mar", result: "The chart lists tablets with water. No covert plan is authorised. The care plan has not been updated since the stroke." }),
    ]),
    stage("readings", H, "Check her readings", "Seated BP is 128/72. What do you measure?", [
      q("h:seated", "distractor", "Repeat the seated reading", "It tells you nothing new. The question is what happens when she stands.", { result: "Seated 126/72 mmHg." }),
      q("h:standing", "key", "Measure her blood pressure standing, at one minute", "This is the key check. A systolic fall of 20 mmHg or more (here 30) is postural hypotension; her blood pressure medicines are a likely cause.", { action: "examination", result: "Seated 128/72. Standing 98/60 at one minute, with dizziness." }),
      q("h:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("h:chart", "useful", "Look at the care home blood pressure chart", "Useful. She has been low-normal for a month, so there is room to reduce.", { action: "home", result: "Seated systolic 118 to 130 mmHg over the past month." }),
    ]),
    stage("results", H, "Check results and history", "Before you close, what else do you need to see?", [
      q("h:lipids", "distractor", "Check her cholesterol", "It will not change today’s plan.", { result: "Lipids requested. There is no result today." }),
      q("h:bloods", "key", "Check kidney function, sodium and potassium", "This is the key check. A low sodium on a diuretic is another reason to reduce treatment.", { action: "bloods", result: "eGFR 42, sodium 131, potassium 3.5 mmol/L." }),
      q("h:ct", "distractor", "Request a CT head", "Nothing calls for it.", { result: "Not requested: no head injury or new neurological signs." }),
      q("h:history", "useful", "Review her stroke history and capacity for this decision", "Useful. She has capacity, so the plan is agreed with her.", { action: "history", result: "Stroke three months ago with dysphagia. She has capacity for this decision." }),
    ]),
  ],
  record: {
    appointment: { time: "13:00", reason: "Care home visit: swallowing and medicines" },
    problems: ["Hypertension", "Stroke (three months ago)", "Dysphagia"],
    medicines: [{ name: "Indapamide 1.5 mg modified-release tablets", directions: "One each morning" }, { name: "Amlodipine 5 mg tablets", directions: "One daily" }, { name: "Clopidogrel 75 mg tablets", directions: "One daily" }, { name: "Atorvastatin 20 mg tablets", directions: "One daily" }],
    medicinesNote: "Prescribed items only.",
    results: [{ when: "Four months ago", text: "eGFR 50, sodium 136, potassium 4.0 mmol/L" }],
    letters: [{
      id: "salt", title: "Speech and language therapy report",
      from: "D. Sample, Speech and Language Therapist", department: "Stroke Rehabilitation",
      address: ["Northfield General Hospital (fictional)", "1 Example Road, Northfield NF1 0AA"],
      date: "Two months ago", to: "The GP, Riverside Medical Practice (fictional)",
      diagnoses: ["Dysphagia after stroke"],
      examination: ["Coughs with thin fluids and with tablets taken with water", "Manages a soft diet with supervision"],
      results: ["Swallow assessment: thin fluids unsafe"],
      recommendations: ["Thickened fluids only; no thin liquids.", "Soft diet with supervision.", "Please review how her medicines are given."],
    }],
    observations: [{ when: "Past month", text: "Care home chart: seated systolic 118 to 130 mmHg" }],
  },
  observations: { bp: { systolic: 128, diastolic: 72, heartRate: 70, recorded: "Reading taken by the care home nurse today: 128/72 mmHg, seated.", arm: "Her upper arm measures 24 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 54, heightM: 1.55 } },
  cues: [{ id: "wishes", raisedBy: "h:symptoms", followUp: "h:wishes", missed: "The patient said she does not want anything done behind her back. You moved on without exploring it.", practise: "Ask what she wants, confirm her capacity for this decision, and agree that nothing is given covertly." }],
  plan: [
    plan("liquids", "Ask the pharmacist for liquid versions of everything", "weak", "Thin liquids are unsafe for her, and it skips whether she needs each medicine."),
    plan("need", "Review whether she still needs each blood pressure medicine", "right", "Her standing blood pressure and falls suggest she is on too much."),
    plan("crush", "Crush the modified-release tablet into yoghurt", "unsafe", "Crushing releases the whole dose at once."),
    plan("standing", "Recheck standing blood pressure within a week", "right", "It shows whether reducing treatment has worked.", true),
    plan("formulation", "Agree a formulation plan with the pharmacist and speech therapist", "right", "Whatever she continues must suit the swallowing advice."),
    plan("covert", "Hide her medicines in food without telling her", "unsafe", "She has capacity; covert administration would be unlawful."),
    plan("bloods", "Repeat U&Es within a week", "right", "Her sodium is low and needs rechecking after the change.", true),
    plan("record", "Update the medicines chart and care plan with her consent", "right", "Staff need written instructions for each medicine and how it is given."),
  ],
  safetyNet: [plan("vague", "Staff to call if they are worried", "weak", "Not specific: staff do not know what to look for or what to do."), plan("fall", "A fall, a blackout or a head injury: call 999 or 111", "right", "She is at risk of another fall."), plan("choke", "Coughing or choking with medicines: stop and tell us the same day", "right", "It would mean the way they are given is still unsafe."), net.none, plan("refuse", "If she declines a medicine: record it and tell us; never hide it", "right", "She has capacity, so a refusal is respected and reported.")],
  rubric: { concerns: { full: ["h:wishes"], partial: ["h:symptoms"] }, serious: { full: ["h:symptoms"], partial: ["h:standing", "h:swallow"] }, history: ["h:meds", "h:swallow", "h:history"] },
  learnMore: [NG136, { title: "Swallowing difficulties: choosing formulations of medicines", source: "Specialist Pharmacy Service", url: "https://www.sps.nhs.uk/home/guidance/swallowing-difficulties/" }],
};

// ---------------------------------------------------------------- Cases 18 and 19: family origin and step one
const STEP1 = "NICE NG136 · choosing step 1 treatment";
const stage2Results = "eGFR 82, potassium 4.2, sodium 140 mmol/L. Urine ACR 1.2 mg/mmol. HbA1c 38. ECG normal.";
const X = "context-black-48-assessment";
const contextBlack48: ClinicVisit = {
  pilot: pilotOf(
    decision(X, ["family-origin", "home", "bloods"], [
      opt("a", "Stage 2 hypertension: calcium channel blocker first", "best", "A daytime average of 156/96 is stage 2, so treatment is offered. She has no type 2 diabetes and describes her family origin as Black African, which makes a calcium channel blocker the step-one choice.", STEP1, "You offer the step-one choice that fits her."),
      opt("b", "Stage 2 hypertension: ACE inhibitor first", "acceptable", "Treatment is right, but for adults of Black African or African-Caribbean family origin without type 2 diabetes, a calcium channel blocker is preferred at step one.", STEP1, "A less effective first choice."),
      opt("c", "Stage 1 hypertension: lifestyle advice only", "unsafe", "Her ambulatory average is above the stage 2 threshold of 150/95. Lifestyle advice alone leaves it untreated.", DX, "Stage 2 hypertension is left untreated."),
      opt("d", "Stage 2, but repeat the monitoring first", "acceptable", "The ambulatory result is valid and clearly stage 2. Repeating it only delays treatment.", DX, "Treatment is delayed for no gain."),
    ]),
    [
      { id: "family-origin", why: "She describes her family origin as Black African, which points to a calcium channel blocker at step one." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is stage 2." },
      { id: "bloods", why: "An HbA1c of 38 means no type 2 diabetes, which would otherwise change the step-one choice." },
    ],
    "You correctly identified stage 2 hypertension and the facts that decide her first medicine.",
    "Your monitor confirms your blood pressure is high enough to recommend a tablet as well as the healthy habits you already have. I asked about your family origin because the evidence shows that for people of Black African or African-Caribbean family origin, a tablet called a calcium channel blocker works better as a first choice. It is based on what you tell me, never on appearance. It can cause ankle swelling, flushing or headaches; tell us if it does. We will check your blood pressure in four weeks.",
  ),
  stages: [
    stage("ask", X, "Ask the patient", "She asks what her high reading means for her. What do you ask?", [
      q("c:job", "distractor", "What do you do for work?", "Background. It does not decide the treatment.", { say: "I’m an accountant." }),
      q("c:why", "useful", "What would you like to understand about the choice of tablet?", "Useful. She wants the reasoning, and to know it rests on what she tells you.", { action: "adherence", say: "Why one tablet and not another. I don’t want to be put on something because of how I look.", after: "c:origin" }),
      q("c:origin", "key", "How would you describe your family origin?", "This is the key question. Family origin, as she describes it, is one of the facts that decide step one. Never infer it from appearance.", { action: "family-origin", say: "My parents are from Ghana. I’d describe myself as Black African. Why do you ask?" }),
      q("c:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("c:symptoms", "useful", "Any headaches, chest pain, breathlessness or vision problems?", "Useful. No red-flag symptoms.", { action: "symptoms", say: "No, none of those. I feel well." }),
      q("c:pregnancy", "useful", "Could you be pregnant, or are you planning a pregnancy?", "Useful. It would change which medicines are safe.", { action: "pregnancy", say: "No, and I’m not planning one." }),
      q("c:lifestyle", "useful", "Tell me about salt, exercise and smoking", "Useful. Her lifestyle is already good, so treatment is not a substitute for it.", { action: "lifestyle", say: "I cook at home with hardly any salt, I walk to work and I don’t smoke." }),
    ]),
    stage("medicines", X, "Check what she takes", "Her record shows no repeat medicines. What do you check?", [
      q("c:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative.", { say: "The one near my office." }),
      q("c:meds", "key", "Do you take any medicines, or anything you buy yourself?", "This is the key question. Nothing she takes raises blood pressure or would interact.", { action: "meds", say: "Nothing at all. No painkillers or supplements." }),
      q("c:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a first prescription.", { action: "allergy", say: "None that I know of." }),
      q("c:liquid", "distractor", "Ask whether she would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("c:formulary", "useful", "Check the local formulary for first-line choices", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: amlodipine is listed as a first-line calcium channel blocker. Check your own ICB formulary." }),
    ]),
    stage("readings", X, "Check her readings", "Clinic BP was 164/100. What do you look at?", [
      q("c:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("c:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("c:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("c:exam", "useful", "Examine her: pulse, standing blood pressure and fundi", "Useful. No postural drop and normal fundi.", { action: "examination", result: "Pulse regular. Standing 160/98 mmHg at one minute. Fundi normal." }),
    ]),
    stage("results", X, "Check results and history", "Before you close, what else do you need to see?", [
      q("c:cxr", "distractor", "Request a chest X-ray", "Not part of the assessment for hypertension.", { result: "Chest X-ray requested. There is no result today." }),
      q("c:bloods", "key", "Check kidney function, HbA1c, urine and ECG", "This is the key check. No diabetes and no target-organ damage.", { action: "bloods", result: stage2Results }),
      q("c:ultrasound", "distractor", "Request a renal ultrasound", "Nothing calls for it.", { result: "Not requested: kidney function and urine are normal." }),
      q("c:history", "useful", "Review her other conditions", "Useful. Nothing else changes the choice.", { action: "history", result: "No type 2 diabetes, kidney disease, cardiovascular disease or heart failure." }),
    ]),
  ],
  record: {
    appointment: { time: "10:20", reason: "New hypertension: treatment discussion" },
    problems: ["Hypertension (new)"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "Two weeks ago", text: "Baseline bloods, urine ACR and ECG reported" }],
    letters: abpmLetter("156/96", "her"),
    observations: [{ when: "Three weeks ago", text: "Clinic BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 76, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "Her upper arm measures 30 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 72, heightM: 1.66 } },
  cues: [{ id: "why", raisedBy: "c:origin", followUp: "c:why", missed: "The patient asked why you wanted to know her family origin. You moved on without exploring it.", practise: "Explain why you ask, that it rests on what she tells you, and what it changes." }],
  plan: [
    plan("lifestyle-only", "Lifestyle advice alone, review in three months", "weak", "Stage 2 hypertension needs the offer of drug treatment as well."),
    plan("ccb", "Offer a calcium channel blocker as step one", "right", "It is the step-one choice for her family origin, without type 2 diabetes."),
    plan("assume", "Choose her medicine without asking about family origin or diabetes", "unsafe", "Step one depends on those facts; guessing them, or going by appearance, risks the wrong medicine."),
    plan("explain", "Explain why this medicine is the first choice for her", "right", "She asked for the reasoning."),
    plan("review", "Review blood pressure and side effects in four weeks", "right", "A first prescription is reviewed at about four weeks.", true),
    plan("no-review", "Put the medicine on repeat with no review", "unsafe", "Nobody would check that it works or that she tolerates it."),
    plan("home", "Ask her to keep home readings before the review", "right", "Home readings show whether treatment is working.", true),
    plan("acei", "Offer an ACE inhibitor as step one", "weak", "It would lower her blood pressure, but it is not the preferred first choice for her."),
  ],
  safetyNet: [net.vague, plan("oedema", "Ankle swelling, flushing or headaches: tell us, there are alternatives", "right", "These are the common side effects of a calcium channel blocker."), net.redflags, net.none, plan("dizzy", "Dizzy or faint: contact us", "right", "It could mean her blood pressure is running too low.")],
  rubric: { concerns: { full: ["c:why"], partial: ["c:origin"] }, serious: { full: ["c:symptoms"], partial: ["c:exam"] }, history: ["c:meds", "c:allergy", "c:history"] },
  learnMore: [NG136, BHF_HOME],
};

const N = "context-south-asian-48-assessment";
const contextSouthAsian48: ClinicVisit = {
  pilot: pilotOf(
    decision(N, ["family-origin", "home", "bloods"], [
      opt("a", "Stage 2 hypertension: ACE inhibitor or ARB first", "best", "A daytime average of 156/96 is stage 2, so treatment is offered. He is under 55 without type 2 diabetes, and South Asian family origin does not change step one, so an ACE inhibitor or ARB is the choice.", STEP1, "You offer the step-one choice for his age."),
      opt("b", "Stage 2 hypertension: calcium channel blocker first", "acceptable", "Treatment is right, but the rule that favours a calcium channel blocker applies to Black African or African-Caribbean family origin, not South Asian.", STEP1, "A rule is applied to the wrong group."),
      opt("c", "Stage 1 hypertension: lifestyle advice only", "unsafe", "His ambulatory average is above the stage 2 threshold of 150/95. Lifestyle advice alone leaves it untreated.", DX, "Stage 2 hypertension is left untreated."),
      opt("d", "Stage 2, but repeat the monitoring first", "acceptable", "The ambulatory result is valid and clearly stage 2. Repeating it only delays treatment.", DX, "Treatment is delayed for no gain."),
    ]),
    [
      { id: "family-origin", why: "He describes his family origin as South Asian, which does not change the step-one choice." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is stage 2." },
      { id: "bloods", why: "An HbA1c of 38 means no type 2 diabetes, and normal kidney function allows an ACE inhibitor." },
    ],
    "You correctly identified stage 2 hypertension and offered the step-one choice for his age.",
    "Your monitor confirms your blood pressure needs treating. You asked whether being South Asian changes the tablet: for the first tablet it does not. Under 55 and without diabetes, the recommended first choice is an ACE inhibitor, or a similar tablet if that does not suit you. Your background does matter when we work out your risk of heart disease, which is higher for South Asian people, so we will take that into account. I’ll check a blood test a week or two after you start, and your blood pressure in four weeks.",
  ),
  stages: [
    stage("ask", N, "Ask the patient", "He asks which tablet would suit him best. What do you ask?", [
      q("n:commute", "distractor", "How do you get to work?", "Background. It does not decide the treatment.", { say: "I drive." }),
      q("n:heard", "useful", "What have you heard about tablets and your background?", "Useful. He has heard a rule that does not apply to him and wants the reasoning.", { action: "adherence", say: "A friend said Asian people get a different tablet. I’d like to know why you pick one over another.", after: "n:origin" }),
      q("n:origin", "key", "How would you describe your family origin?", "This is the key question. Family origin, as he describes it, is checked before choosing step one. Never infer it from appearance.", { action: "family-origin", say: "My family is Gujarati; I’d say South Asian. Does that change which tablet I get?" }),
      q("n:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("n:symptoms", "useful", "Any headaches, chest pain, breathlessness or vision problems?", "Useful. No red-flag symptoms.", { action: "symptoms", say: "No, none of those. I feel well." }),
      q("n:lifestyle", "useful", "Tell me about work, exercise, salt and smoking", "Useful. Salt and activity are things he can change alongside treatment.", { action: "lifestyle", say: "Office job, not much exercise. I don’t smoke. Family meals are quite salty." }),
    ]),
    stage("medicines", N, "Check what he takes", "His record shows no repeat medicines. What do you check?", [
      q("n:pharmacy", "distractor", "Ask which pharmacy he uses", "Administrative.", { say: "The one by the station." }),
      q("n:meds", "key", "Do you take any medicines, or anything you buy yourself?", "This is the key question. Nothing he takes raises blood pressure or would interact.", { action: "meds", say: "Nothing at all. No painkillers or supplements." }),
      q("n:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a first prescription.", { action: "allergy", say: "None that I know of." }),
      q("n:liquid", "distractor", "Ask whether he would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("n:formulary", "useful", "Check the local formulary for first-line choices", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: ramipril and losartan are listed first line under 55. Check your own ICB formulary." }),
    ]),
    stage("readings", N, "Check his readings", "Clinic BP was 164/100. What do you look at?", [
      q("n:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("n:abpm", "key", "Review his ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("n:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("n:exam", "useful", "Examine him: pulse, standing blood pressure and fundi", "Useful. No postural drop and normal fundi.", { action: "examination", result: "Pulse regular. Standing 160/98 mmHg at one minute. Fundi normal." }),
    ]),
    stage("results", N, "Check results and history", "Before you close, what else do you need to see?", [
      q("n:cxr", "distractor", "Request a chest X-ray", "Not part of the assessment for hypertension.", { result: "Chest X-ray requested. There is no result today." }),
      q("n:bloods", "key", "Check kidney function, HbA1c, urine and ECG", "This is the key check. No diabetes, and kidney function that allows an ACE inhibitor.", { action: "bloods", result: stage2Results }),
      q("n:ultrasound", "distractor", "Request a renal ultrasound", "Nothing calls for it.", { result: "Not requested: kidney function and urine are normal." }),
      q("n:history", "useful", "Review his other conditions", "Useful. Nothing else changes the choice.", { action: "history", result: "No type 2 diabetes, kidney disease, cardiovascular disease or heart failure." }),
    ]),
  ],
  record: {
    appointment: { time: "11:30", reason: "New hypertension: treatment discussion" },
    problems: ["Hypertension (new)"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "Two weeks ago", text: "Baseline bloods, urine ACR and ECG reported" }],
    letters: abpmLetter("156/96", "him"),
    observations: [{ when: "Three weeks ago", text: "Clinic BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 74, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "His upper arm measures 31 cm round.", positions: positions("his"), cuffs: cuffs("standard") }, body: { weightKg: 82, heightM: 1.74 } },
  cues: [{ id: "heard", raisedBy: "n:origin", followUp: "n:heard", missed: "The patient asked whether his background changes his tablet. You moved on without exploring it.", practise: "Ask what he has heard, then explain what his background does and does not change." }],
  plan: [
    plan("lifestyle-only", "Lifestyle advice alone, review in three months", "weak", "Stage 2 hypertension needs the offer of drug treatment as well."),
    plan("acei", "Offer an ACE inhibitor or ARB as step one", "right", "Under 55 without type 2 diabetes, it is the step-one choice."),
    plan("no-bloods", "Start an ACE inhibitor with no blood test afterwards", "unsafe", "A rise in creatinine or potassium would go unnoticed."),
    plan("bloods", "Check U&Es one to two weeks after starting", "right", "Kidney function and potassium are checked after starting and after each dose change.", true),
    plan("explain", "Explain that his background matters for risk scoring, not for step one", "right", "It answers the question he asked."),
    plan("no-review", "Put the medicine on repeat with no review", "unsafe", "Nobody would check that it works or that he tolerates it."),
    plan("review", "Review blood pressure in four weeks", "right", "A first prescription is reviewed at about four weeks.", true),
    plan("ccb", "Offer a calcium channel blocker as step one", "weak", "It would lower his blood pressure, but it is not the step-one choice for him."),
  ],
  safetyNet: [net.vague, net.sick, net.lips, net.none, plan("cough", "A dry cough that will not settle: tell us, there is an alternative", "right", "Cough is a common side effect of ACE inhibitors, and an ARB can replace it.")],
  rubric: { concerns: { full: ["n:heard"], partial: ["n:origin"] }, serious: { full: ["n:symptoms"], partial: ["n:exam"] }, history: ["n:meds", "n:allergy", "n:history"] },
  learnMore: [NG136, BHF_HOME],
};


// ---------------------------------------------------------------- Cases 20 to 22: diabetes, age and albuminuria at step one
const origin = (id: string, say: string, response: string) => q(id, "key", "How would you describe your family origin?", response, { action: "family-origin", say });
const D2 = "context-black-diabetes-assessment";
const contextBlackDiabetes: ClinicVisit = {
  pilot: pilotOf(
    decision(D2, ["family-origin", "meds", "home"], [
      opt("a", "Stage 2 with type 2 diabetes: ARB first", "best", "With type 2 diabetes, an ACE inhibitor or ARB is step one at any age or family origin. For adults of Black African or African-Caribbean family origin, an ARB is preferred over an ACE inhibitor.", STEP1, "You offer the choice that fits his diabetes and background."),
      opt("b", "Stage 2 with type 2 diabetes: ACE inhibitor first", "acceptable", "Diabetes is rightly put first, and an ACE inhibitor is not contraindicated. An ARB is preferred for his family origin.", STEP1, "A reasonable but less preferred choice."),
      opt("c", "Stage 2 hypertension: calcium channel blocker first", "acceptable", "That is the rule for his family origin without diabetes. Type 2 diabetes takes priority and points to an ARB.", STEP1, "His diabetes is left out of the choice."),
      opt("d", "Stage 1 hypertension: lifestyle advice only", "unsafe", "His ambulatory average is above the stage 2 threshold of 150/95, and he has diabetes. Lifestyle advice alone leaves it untreated.", DX, "Stage 2 hypertension is left untreated."),
    ]),
    [
      { id: "family-origin", why: "He describes his family origin as Black African, which makes an ARB preferred over an ACE inhibitor." },
      { id: "meds", why: "He takes metformin for type 2 diabetes, which puts an ACE inhibitor or ARB first at any age or family origin." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is stage 2." },
    ],
    "You correctly put his type 2 diabetes first in choosing step one.",
    "Your monitor confirms your blood pressure needs treating. Because you have type 2 diabetes, the first choice is a tablet that protects your kidneys as well as lowering blood pressure. For people of Black African or African-Caribbean family origin the version called an ARB is preferred, and that is based on what you tell me, never on appearance. I’ll check a blood test a week or two after you start and your blood pressure in four weeks, and make sure your yearly urine and eye checks are up to date.",
  ),
  stages: [
    stage("ask", D2, "Ask the patient", "He has diabetes and now a high blood pressure. What do you ask?", [
      q("d:job", "distractor", "What do you do for work?", "Background. It does not decide the treatment.", { say: "I’m an electrician." }),
      q("d:why", "useful", "What would you like to understand about the choice of tablet?", "Useful. He wants the reasoning explained.", { action: "adherence", say: "Why one tablet over another. I take the metformin every day; I just want it explained.", after: "d:origin" }),
      origin("d:origin", "My family’s Nigerian; I’d say Black African. Does that change what you give me, with my diabetes?", "This is the key question. With type 2 diabetes, Black African or African-Caribbean family origin makes an ARB the one to consider first. Never infer it from appearance."),
      q("d:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("d:symptoms", "useful", "Any headaches, chest pain, breathlessness or vision problems?", "Useful. No red-flag symptoms.", { action: "symptoms", say: "No, none of those. I feel well." }),
      q("d:lifestyle", "useful", "Tell me about diet, exercise and smoking", "Useful. He is already making changes.", { action: "lifestyle", say: "I’ve cut down sugary drinks, I play five-a-side every week and I don’t smoke." }),
    ]),
    stage("medicines", D2, "Check what he takes", "His record shows metformin. What do you check?", [
      q("d:pharmacy", "distractor", "Ask which pharmacy he uses", "Administrative.", { say: "The one on my road." }),
      q("d:meds", "key", "What medicines do you take, including anything you buy?", "This is the key question. Metformin for type 2 diabetes is the fact that takes priority at step one.", { action: "meds", say: "Just the metformin, every day. Nothing else, and nothing from the chemist." }),
      q("d:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a first prescription.", { action: "allergy", say: "None that I know of." }),
      q("d:liquid", "distractor", "Ask whether he would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("d:formulary", "useful", "Check the local formulary for first-line choices", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: losartan is the listed ARB and ramipril the listed ACE inhibitor. Check your own ICB formulary." }),
    ]),
    stage("readings", D2, "Check his readings", "Clinic BP was 164/100. What do you look at?", [
      q("d:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("d:abpm", "key", "Review his ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("d:legs", "distractor", "Measure blood pressure in his legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("d:exam", "useful", "Examine him: pulse, standing blood pressure and fundi", "Useful. No postural drop and normal fundi.", { action: "examination", result: "Pulse regular. Standing 160/98 mmHg at one minute. Fundi normal." }),
    ]),
    stage("results", D2, "Check results and history", "Before you close, what else do you need to see?", [
      q("d:cxr", "distractor", "Request a chest X-ray", "Not part of the assessment for hypertension.", { result: "Chest X-ray requested. There is no result today." }),
      q("d:bloods", "key", "Check kidney function, HbA1c, urine and ECG", "This is the key check. Normal kidney function and potassium allow an ARB.", { action: "bloods", result: "eGFR 82, potassium 4.2, sodium 140 mmol/L. Urine ACR 1.2 mg/mmol. HbA1c 52 on metformin. ECG normal." }),
      q("d:ultrasound", "distractor", "Request a renal ultrasound", "Nothing calls for it.", { result: "Not requested: kidney function and urine are normal." }),
      q("d:history", "useful", "Review his other conditions", "Useful. No kidney or cardiovascular disease. Since February 2026 NICE offers an SGLT2 inhibitor alongside metformin for most people; check his diabetes review has discussed one.", { action: "history", result: "Type 2 diabetes for three years, on metformin. No kidney disease, cardiovascular disease or heart failure." }),
    ]),
  ],
  record: {
    appointment: { time: "09:30", reason: "New hypertension: treatment discussion" },
    problems: ["Type 2 diabetes", "Hypertension (new)"], medicines: [{ name: "Metformin 500 mg tablets", directions: "One twice daily" }], medicinesNote: "Prescribed items only.",
    results: [{ when: "Two weeks ago", text: "Baseline bloods, urine ACR and ECG reported" }],
    letters: abpmLetter("156/96", "him"),
    observations: [{ when: "Three weeks ago", text: "Clinic BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 78, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "His upper arm measures 33 cm round.", positions: positions("his"), cuffs: cuffs("large") }, body: { weightKg: 90, heightM: 1.8 } },
  cues: [{ id: "why", raisedBy: "d:origin", followUp: "d:why", missed: "The patient asked whether his background changes his treatment. You moved on without exploring it.", practise: "Explain why you ask, that it rests on what he tells you, and how diabetes and family origin together decide the choice." }],
  plan: [
    plan("lifestyle-only", "Lifestyle advice alone, review in three months", "weak", "Stage 2 hypertension with diabetes needs the offer of drug treatment as well."),
    plan("arb", "Offer an ARB as step one", "right", "With type 2 diabetes and his family origin, an ARB is the preferred first choice."),
    plan("no-bloods", "Start it with no blood test afterwards", "unsafe", "A rise in creatinine or potassium would go unnoticed."),
    plan("bloods", "Check U&Es one to two weeks after starting", "right", "Kidney function and potassium are checked after starting and after each dose change.", true),
    plan("screening", "Check his annual urine ACR and eye screening are up to date", "right", "Both matter more now that he has hypertension as well as diabetes."),
    plan("no-review", "Put the medicine on repeat with no review", "unsafe", "Nobody would check that it works or that he tolerates it."),
    plan("review", "Review blood pressure in four weeks", "right", "A first prescription is reviewed at about four weeks.", true),
    plan("ccb", "Offer a calcium channel blocker as step one", "weak", "It would lower his blood pressure, but with diabetes an ARB comes first."),
  ],
  safetyNet: [net.vague, net.sick, net.redflags, net.none, plan("dizzy", "Dizzy or faint: contact us", "right", "It could mean his blood pressure is running too low.")],
  rubric: { concerns: { full: ["d:why"], partial: ["d:origin"] }, serious: { full: ["d:symptoms"], partial: ["d:exam"] }, history: ["d:meds", "d:allergy", "d:history"] },
  learnMore: [NG136, BHF_HOME],
};

const W = "context-age-58-assessment";
const contextAge58: ClinicVisit = {
  pilot: pilotOf(
    decision(W, ["symptoms", "home", "bloods"], [
      opt("a", "Stage 2 hypertension: calcium channel blocker first", "best", "A daytime average of 156/96 is stage 2, so treatment is offered. At 55 or over without type 2 diabetes, a calcium channel blocker is step one, whatever the family origin.", STEP1, "You offer the step-one choice for her age."),
      opt("b", "Stage 2 hypertension: ACE inhibitor first", "acceptable", "Treatment is right, but an ACE inhibitor is the first choice under 55. At 58 without diabetes, a calcium channel blocker is preferred.", STEP1, "A less effective first choice for her age."),
      opt("c", "Stage 1 hypertension: lifestyle advice only", "unsafe", "Her ambulatory average is above the stage 2 threshold of 150/95. Lifestyle advice alone leaves it untreated.", DX, "Stage 2 hypertension is left untreated."),
      opt("d", "Stage 2, but repeat the monitoring first", "acceptable", "The ambulatory result is valid and clearly stage 2. Repeating it only delays treatment.", DX, "Treatment is delayed for no gain."),
    ]),
    [
      { id: "symptoms", why: "No red-flag symptoms, so this is a planned decision." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is stage 2." },
      { id: "bloods", why: "An HbA1c of 38 means no type 2 diabetes, so her age decides step one." },
    ],
    "You correctly identified stage 2 hypertension and that her age decides step one.",
    "Yes, your age does change it. Your monitor confirms your blood pressure needs treating, and from 55 onwards, for people without diabetes, a tablet called a calcium channel blocker works best as the first choice, whatever your background. It can cause ankle swelling, flushing or headaches; tell us if it does. Cutting down on salty sauces will help too. We will check your blood pressure in four weeks.",
  ),
  stages: [
    stage("ask", W, "Ask the patient", "She asks whether her age changes the tablet. What do you ask?", [
      q("w:job", "distractor", "What do you do for work?", "Background. It does not decide the treatment.", { say: "I run a small café." }),
      q("w:why", "useful", "What would you like to understand about the choice of tablet?", "Useful. She wants to know what decides it and how long it is for.", { action: "adherence", say: "Whether it’s my age that decides it, and whether I’d be on it for life.", after: "w:symptoms" }),
      q("w:symptoms", "key", "Any headaches, chest pain, breathlessness or vision problems?", "This is the key question. No red-flag symptoms, so this is a planned decision, and she has told you what she wants to know.", { action: "symptoms", say: "No, I feel well. I just want to know why I’d get one tablet and not another at my age." }),
      q("w:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("w:origin", "useful", "How would you describe your family origin?", "Useful to record in her own words. At 55 or over without type 2 diabetes it does not change step one.", { action: "family-origin", say: "Chinese. I’d say East Asian." }),
      q("w:lifestyle", "useful", "Tell me about salt, exercise and smoking", "Useful. Soy sauce most days is a lot of salt.", { action: "lifestyle", say: "I swim twice a week and I don’t smoke. I cook with soy sauce most days." }),
    ]),
    stage("medicines", W, "Check what she takes", "Her record shows no repeat medicines. What do you check?", [
      q("w:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative.", { say: "The one next to the café." }),
      q("w:meds", "key", "Do you take any medicines, or anything you buy yourself?", "This is the key question. Nothing she takes raises blood pressure or would interact.", { action: "meds", say: "Nothing at all. No painkillers or supplements." }),
      q("w:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a first prescription.", { action: "allergy", say: "None that I know of." }),
      q("w:liquid", "distractor", "Ask whether she would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("w:formulary", "useful", "Check the local formulary for first-line choices", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: amlodipine is listed as a first-line calcium channel blocker. Check your own ICB formulary." }),
    ]),
    stage("readings", W, "Check her readings", "Clinic BP was 164/100. What do you look at?", [
      q("w:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("w:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("w:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("w:exam", "useful", "Examine her: pulse, standing blood pressure and fundi", "Useful. No postural drop and normal fundi.", { action: "examination", result: "Pulse regular. Standing 160/98 mmHg at one minute. Fundi normal." }),
    ]),
    stage("results", W, "Check results and history", "Before you close, what else do you need to see?", [
      q("w:cxr", "distractor", "Request a chest X-ray", "Not part of the assessment for hypertension.", { result: "Chest X-ray requested. There is no result today." }),
      q("w:bloods", "key", "Check kidney function, HbA1c, urine and ECG", "This is the key check. No diabetes, so her age decides step one.", { action: "bloods", result: stage2Results }),
      q("w:ultrasound", "distractor", "Request a renal ultrasound", "Nothing calls for it.", { result: "Not requested: kidney function and urine are normal." }),
      q("w:history", "useful", "Review her other conditions", "Useful. Nothing else changes the choice.", { action: "history", result: "No type 2 diabetes, kidney disease, cardiovascular disease or heart failure." }),
    ]),
  ],
  record: {
    appointment: { time: "14:00", reason: "New hypertension: treatment discussion" },
    problems: ["Hypertension (new)"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "Two weeks ago", text: "Baseline bloods, urine ACR and ECG reported" }],
    letters: abpmLetter("156/96", "her"),
    observations: [{ when: "Three weeks ago", text: "Clinic BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 72, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "Her upper arm measures 27 cm round.", positions: positions("her"), cuffs: cuffs("standard") }, body: { weightKg: 60, heightM: 1.6 } },
  cues: [{ id: "why", raisedBy: "w:symptoms", followUp: "w:why", missed: "The patient said she wants to know why she would get one tablet and not another. You moved on without exploring it.", practise: "Ask what she wants to understand, then explain that her age decides the first tablet." }],
  plan: [
    plan("lifestyle-only", "Lifestyle advice alone, review in three months", "weak", "Stage 2 hypertension needs the offer of drug treatment as well."),
    plan("ccb", "Offer a calcium channel blocker as step one", "right", "At 55 or over without type 2 diabetes, it is the step-one choice."),
    plan("accept", "Accept her readings because she is nearly 60", "unsafe", "The same targets apply until 80; leaving stage 2 hypertension untreated risks stroke and heart disease."),
    plan("explain", "Explain that her age, not her background, decides step one", "right", "It answers the question she asked."),
    plan("review", "Review blood pressure and side effects in four weeks", "right", "A first prescription is reviewed at about four weeks.", true),
    plan("no-review", "Put the medicine on repeat with no review", "unsafe", "Nobody would check that it works or that she tolerates it."),
    plan("home", "Ask her to keep home readings before the review", "right", "Home readings show whether treatment is working.", true),
    plan("acei", "Offer an ACE inhibitor as step one", "weak", "It would lower her blood pressure, but it is the first choice under 55, not at 58."),
  ],
  safetyNet: [net.vague, plan("oedema", "Ankle swelling, flushing or headaches: tell us, there are alternatives", "right", "These are the common side effects of a calcium channel blocker."), net.redflags, net.none, plan("dizzy", "Dizzy or faint: contact us", "right", "It could mean her blood pressure is running too low.")],
  rubric: { concerns: { full: ["w:why"], partial: ["w:symptoms"] }, serious: { full: ["w:symptoms"], partial: ["w:exam"] }, history: ["w:meds", "w:allergy", "w:history"] },
  learnMore: [NG136, BHF_HOME],
};

const L = "context-albuminuria-assessment";
const contextAlbuminuria: ClinicVisit = {
  pilot: pilotOf(
    decision(L, ["family-origin", "home", "bloods"], [
      opt("a", "Stage 2 with heavy albuminuria: ARB first", "best", "An ACR of 70 or more with diabetes and CKD makes renin-angiotensin blockade the priority, ahead of the age and family-origin rule. For African-Caribbean family origin an ARB is preferred, with a clinic target below 130/80.", CKD, "You put kidney protection first."),
      opt("b", "Stage 2 at 58: calcium channel blocker first", "unsafe", "That is the rule for her age without diabetes or kidney disease. Applying it here ignores heavy albuminuria and leaves her kidneys unprotected.", CKD, "Her kidneys go unprotected."),
      opt("c", "Stage 2 with diabetes: ACE inhibitor first", "acceptable", "Renin-angiotensin blockade is the right class. For African-Caribbean family origin an ARB is preferred over an ACE inhibitor.", STEP1, "A reasonable but less preferred choice."),
      opt("d", "Kidney disease: refer before treating", "acceptable", "Referral may be reasonable, but starting an ARB is done in primary care and should not wait for a clinic appointment.", CKD, "Kidney protection is delayed."),
    ]),
    [
      { id: "family-origin", why: "She describes her family origin as African-Caribbean, which makes an ARB preferred over an ACE inhibitor." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is stage 2." },
      { id: "bloods", why: "A confirmed ACR of 85 with diabetes and CKD makes renin-angiotensin blockade the priority and lowers the target." },
    ],
    "You correctly put her albuminuric kidney disease ahead of the age and family-origin rule.",
    "Yes, they are linked: high blood pressure strains the kidneys, and kidneys under strain leak protein. That changes which tablet is best. The usual rule for your age would be a different tablet, but with protein in the urine the priority is one that protects the kidneys, called an ARB. We aim lower than usual, below 130 over 80. I’ll check a blood test a week or two after you start. There is also a diabetes tablet that protects the kidneys, which we should talk about.",
  ),
  stages: [
    stage("ask", L, "Ask the patient", "She asks whether the protein and her blood pressure are linked. What do you ask?", [
      q("l:job", "distractor", "What do you do for work?", "Background. It does not decide the treatment.", { say: "I’m a care assistant." }),
      q("l:linked", "useful", "What have you been told about the protein in your urine?", "Useful. She needs the link explained, and what it means for her kidneys.", { action: "adherence", say: "Only that it’s there. I take my metformin every day. Is it my kidneys?", after: "l:origin" }),
      origin("l:origin", "Jamaican; I’d say African-Caribbean. Are the protein and my blood pressure linked?", "This is the key question. Black African or African-Caribbean family origin makes an ARB the one to consider first. Never infer it from appearance."),
      q("l:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Fine." }),
      q("l:symptoms", "useful", "Any swelling, breathlessness or trouble passing urine?", "Useful. No symptoms.", { action: "symptoms", say: "No swelling, no breathlessness, no trouble passing water. I feel well." }),
      q("l:lifestyle", "useful", "Tell me about diet, exercise and smoking", "Useful. Salt from processed food is something she can change.", { action: "lifestyle", say: "A lot of processed food and not much exercise. I don’t smoke." }),
    ]),
    stage("medicines", L, "Check what she takes", "Her record shows metformin. What do you check?", [
      q("l:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative.", { say: "The one by the bus station." }),
      q("l:meds", "key", "Check what she takes and whether she has ever had an ACE inhibitor or ARB", "This is the key check. She has never had the medicine that protects the kidneys.", { action: "meds", result: "Metformin daily. She has never had an ACE inhibitor or ARB. She buys no anti-inflammatory painkillers." }),
      q("l:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before a first prescription.", { action: "allergy", say: "None that I know of." }),
      q("l:liquid", "distractor", "Ask whether she would prefer a liquid", "Not relevant to the choice.", { say: "Tablets are fine." }),
      q("l:formulary", "useful", "Check the local formulary for CKD with albuminuria", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: losartan is the listed ARB for CKD with albuminuria. Check your own ICB formulary." }),
    ]),
    stage("readings", L, "Check her readings", "Clinic BP was 164/100. What do you look at?", [
      q("l:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("l:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("l:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("l:exam", "useful", "Check her pulse, ankles and standing blood pressure", "Useful. No oedema and no postural drop.", { action: "examination", result: "Pulse regular. Standing 160/98 mmHg; no postural drop. No oedema." }),
    ]),
    stage("results", L, "Check results and history", "Before you close, what else do you need to see?", [
      q("l:cxr", "distractor", "Request a chest X-ray", "Nothing calls for it.", { result: "Chest X-ray requested. There is no result today." }),
      q("l:bloods", "key", "Check her urine ACR, kidney function and potassium", "This is the key check. With diabetes, an ACR of 3 or more already calls for an ACE inhibitor or ARB; 70 or more also lowers the target to below 130/80.", { action: "bloods", result: "Urine ACR 85 mg/mmol, confirmed on a second sample. eGFR 48, creatinine 126 µmol/L. Potassium 4.4, sodium 138 mmol/L." }),
      q("l:biopsy", "distractor", "Request a kidney biopsy", "That is a specialist decision, and nothing here calls for it.", { result: "Not requested." }),
      q("l:history", "useful", "Review her other conditions", "Useful. Ten years of diabetes is why the albuminuria matters so much. NICE (2026) also offers an SGLT2 inhibitor once the ARB dose is optimised.", { action: "history", result: "Type 2 diabetes for 10 years, on metformin. No cardiovascular disease or heart failure." }),
    ]),
  ],
  record: {
    appointment: { time: "15:50", reason: "Protein in urine and high blood pressure" },
    problems: ["Type 2 diabetes", "CKD stage 3a", "Hypertension (new)"], medicines: [{ name: "Metformin 500 mg tablets", directions: "One twice daily" }], medicinesNote: "Prescribed items only.",
    results: [{ when: "Three months ago", text: "eGFR 50, urine ACR 80 mg/mmol" }],
    letters: abpmLetter("156/96", "her"),
    observations: [{ when: "Three weeks ago", text: "Clinic BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 80, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "Her upper arm measures 34 cm round.", positions: positions("her"), cuffs: cuffs("large") }, body: { weightKg: 84, heightM: 1.62 } },
  cues: [{ id: "linked", raisedBy: "l:origin", followUp: "l:linked", missed: "The patient asked whether the protein and her blood pressure are linked. You moved on without exploring it.", practise: "Ask what she has been told, then explain how blood pressure and the kidneys affect each other." }],
  plan: [
    plan("three-months", "Recheck in three months", "weak", "Too slow: she has stage 2 hypertension and heavy albuminuria."),
    plan("arb", "Offer an ARB as step one", "right", "With an ACR of 70 or more it protects her kidneys, and it is preferred for her family origin."),
    plan("ccb", "Start a calcium channel blocker and leave the urine result", "unsafe", "It ignores the albuminuria, so kidney damage continues."),
    plan("bloods", "Check U&Es one to two weeks after starting", "right", "Kidney function and potassium are checked after starting and after each dose increase.", true),
    plan("target", "Aim for a clinic blood pressure below 130/80", "right", "That is the target when the ACR is 70 or more."),
    plan("no-bloods", "Start it with no blood test until the annual review", "unsafe", "A rise in creatinine or potassium would go unnoticed."),
    plan("review", "Recheck blood pressure in four weeks", "right", "It shows whether the new medicine is bringing her towards target.", true),
    plan("refer", "Refer to the kidney clinic and wait", "weak", "Referral may be reasonable, but the ARB should start now."),
  ],
  safetyNet: [net.vague, net.sick, plan("dizzy", "Dizzy or faint on the new tablet: contact us", "right", "It could mean her blood pressure is running too low."), net.none, net.redflags],
  rubric: { concerns: { full: ["l:linked"], partial: ["l:origin"] }, serious: { full: ["l:symptoms"], partial: ["l:exam"] }, history: ["l:meds", "l:allergy", "l:history"] },
  learnMore: [NG136, { title: "Chronic kidney disease: assessment and management (NG203)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng203" }],
};

/** A laboratory panel: [test, value, unit, reference range, flag]. Fictional laboratory. */
const lab = (id: string, title: string, when: string, tests: [string, string, string, string, ("H" | "L")?][]): LabReport => ({ id, title, when, from: "Northfield Pathology (fictional)", tests: tests.map(([name, value, unit, range, flag]) => ({ name, value, ...(unit ? { unit } : {}), range, ...(flag ? { flag } : {}) })) });
const NG28 = guidelineLink("ng28");
const NG49 = guidelineLink("ng49");
const PH38 = guidelineLink("ph38");
const BSG_LFT = { title: "Guidelines on the management of abnormal liver blood tests (Gut 2018;67:6–19)", source: "British Society of Gastroenterology", url: "https://doi.org/10.1136/gutjnl-2017-314924" };
const DIAG_T2 = cite("ph38", "1.5.7");
const LIVER = cite("ng49", "1.3.2");
// ---------------------------------------------------------------- Case 23: Two New Diagnoses, Then the Liver
const Z = "context-diabetes-liver-assessment";
const diabetesLiver: ClinicVisit = {
  pilot: pilotOf(
    decision(Z, ["symptoms", "home", "bloods"], [
      opt("a", "Type 2 diabetes and stage 2 hypertension: treat both today", "acceptable", "Her blood pressure is confirmed, but one HbA1c without symptoms does not diagnose diabetes. Repeat it first: the result decides her first blood pressure tablet.", DIAG_T2, "A diagnosis is made on one unconfirmed test."),
      opt("b", "Stage 2 hypertension; HbA1c needs repeating to confirm diabetes", "best", "A daytime average of 156/96 is stage 2. An HbA1c of 48 or more needs a second test when there are no symptoms. Diabetes would make an ARB her first tablet, so confirm it: it takes days, not months.", DIAG_T2, "You confirm before you label and treat."),
      opt("c", "Prediabetes: lifestyle advice only", "unsafe", "An HbA1c of 52 is above the diabetes threshold of 48, not in the prediabetes range. Her blood pressure is stage 2 and needs treatment too.", DIAG_T2, "Both conditions are left untreated."),
      opt("d", "Stage 2 hypertension: amlodipine for her family origin", "acceptable", "That fits African-Caribbean family origin without diabetes. If the repeat test confirms diabetes, an ARB comes first, so wait the few days for the result.", STEP1, "The first tablet may be the wrong class."),
    ]),
    [
      { id: "symptoms", why: "No thirst, weight loss or blurred vision, so one HbA1c is not enough: it must be repeated." },
      { id: "home", why: "A daytime ambulatory average of 156/96 is stage 2." },
      { id: "bloods", why: "An HbA1c of 52 on one sample is in the diabetes range but unconfirmed." },
    ],
    "You correctly confirmed the diabetes before letting it decide her first blood pressure tablet.",
    "Your monitor confirms your blood pressure is high, and your sugar test is in the range for diabetes. Without symptoms we always repeat that test before calling it diabetes, and the answer matters: if you have diabetes, the best blood pressure tablet is a different one. I’ll repeat the test this week and see you in two weeks to agree treatment. If it is diabetes, the diabetes nurse will see you as well.",
  ),
  stages: [
    stage("ask", Z, "Ask the patient", "She has two raised results from a health check. What do you ask?", [
      q("z:job", "distractor", "What do you do for work?", "Background. It does not change today’s decision.", { say: "I run the front desk at a dental surgery." }),
      q("z:worry", "useful", "What worries you most about the sugar result?", "Useful. Her fear is specific, and it gives you something to talk through: what treatment and the yearly checks prevent.", { action: "adherence", say: "My mum went blind from her diabetes. I don’t want to end up like her.", after: "z:symptoms" }),
      q("z:symptoms", "key", "Any thirst, passing more urine, weight loss or blurred vision?", "This is the key question. Without symptoms, NICE says repeat an HbA1c of 48 or more before diagnosing type 2 diabetes.", { action: "symptoms", say: "No, none of that. A bit tired, but I work long hours. I’m frightened about the sugar result, though." }),
      q("z:sleep", "distractor", "How are you sleeping?", "Not what decides today’s question.", { say: "Not bad." }),
      q("z:origin", "useful", "How would you describe your family origin?", "Useful to record in her own words. With diabetes it changes which blood pressure tablet is preferred.", { action: "family-origin", say: "My parents came from Trinidad. I’d say African-Caribbean." }),
      q("z:lifestyle", "useful", "Tell me about diet, exercise, alcohol and smoking", "Useful. Diet, weight and activity matter for both conditions, and later for her liver.", { action: "lifestyle", say: "Takeaways most nights and no real exercise. About ten units a week. I’ve never smoked." }),
    ]),
    stage("medicines", Z, "Check what she takes", "Her record shows no repeat medicines. What do you check?", [
      q("z:pharmacy", "distractor", "Ask which pharmacy she uses", "Administrative.", { say: "The one on the high street." }),
      q("z:meds", "key", "Do you take any medicines, or anything you buy yourself?", "This is the key question. Nothing she takes raises blood pressure or glucose, but note the supplement: it matters later.", { action: "meds", say: "Nothing on prescription. I take turmeric capsules from the health shop for my knees." }),
      q("z:allergy", "useful", "Any allergies or reactions to medicines?", "Useful to record before any new medicine.", { action: "allergy", say: "None that I know of." }),
      q("z:pregnancy", "useful", "Could you be pregnant, or are you planning a pregnancy?", "Useful. ACE inhibitors and ARBs must be avoided in pregnancy, so ask before starting one.", { action: "pregnancy", say: "No. I’ve had the coil for years, and we’re not planning any more children." }),
      q("z:liquid", "distractor", "Ask whether she would prefer liquid medicines", "Too soon. No medicine has been decided.", { say: "Tablets are fine." }),
      q("z:formulary", "useful", "Check the local formulary", "Useful. Suitability for the patient comes first, then the formulary.", { action: "formulary", result: "Illustrative formulary: metformin for type 2 diabetes; losartan the listed ARB; ramipril the listed ACE inhibitor. Check your own ICB formulary." }),
    ]),
    stage("readings", Z, "Check her readings", "Clinic BP was 164/100. What do you look at?", [
      q("z:repeat", "distractor", "Repeat the clinic reading until it falls", "Repeating until you like the number is not a valid measurement.", { result: "Third reading: 160/98 mmHg." }),
      q("z:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. With a clinic reading of 160/100 or more, a daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
      q("z:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("z:exam", "useful", "Measure her weight, height and standing blood pressure", "Useful. A BMI of 33 matters for diabetes, blood pressure and, later, her liver.", { action: "examination", result: "Weight 92 kg, height 1.67 m (BMI 33). Standing 158/98 mmHg; no postural drop." }),
    ]),
    stage("results", Z, "Check results and history", "Before you close, what else do you need to see?", [
      q("z:cxr", "distractor", "Request a chest X-ray", "Not part of the assessment.", { result: "Chest X-ray requested. There is no result today." }),
      q("z:bloods", "key", "Review her blood and urine results", "This is the key check. One HbA1c of 52 is in the diabetes range; normal kidney function and urine mean no kidney involvement yet.", { action: "bloods", result: "HbA1c 52 mmol/mol on a single sample. eGFR 96, potassium 4.2. Urine ACR 1.1 mg/mmol. ALT 46. Full reports are in her record." }),
      q("z:ogtt", "distractor", "Arrange an oral glucose tolerance test", "Not needed. A repeat HbA1c is the confirmatory test here.", { result: "Not requested." }),
      q("z:history", "useful", "Review her other conditions and family history", "Useful. A mother with type 2 diabetes and a father with a stroke add to her risk.", { action: "history", result: "No kidney, heart or liver disease recorded. Mother had type 2 diabetes; father had a stroke at 62." }),
    ]),
  ],
  record: {
    appointment: { time: "11:30", reason: "Raised blood pressure and sugar test" },
    problems: ["Raised blood pressure (confirmed on ABPM)", "HbA1c in the diabetes range: one sample"], medicines: [], medicinesNote: "No repeat medicines.",
    results: [{ when: "Last week", text: "Health check bloods and urine reported" }],
    reports: [
      lab("hba1c", "HbA1c", "Last week", [["HbA1c", "52", "mmol/mol", "Less than 42", "H"]]),
      lab("renal", "Renal profile", "Last week", [["Sodium", "139", "mmol/L", "133–146"], ["Potassium", "4.2", "mmol/L", "3.5–5.3"], ["Urea", "4.4", "mmol/L", "2.5–7.8"], ["Creatinine", "62", "µmol/L", "45–84"], ["eGFR", "96", "mL/min/1.73 m²", "60 or more"]]),
      lab("liver", "Liver profile", "Last week", [["ALT", "46", "U/L", "Up to 40", "H"], ["Alkaline phosphatase", "81", "U/L", "30–130"], ["Bilirubin", "8", "µmol/L", "Up to 21"], ["Albumin", "42", "g/L", "35–50"]]),
      lab("fbc", "Full blood count", "Last week", [["Haemoglobin", "131", "g/L", "115–165"], ["White cell count", "6.6", "×10⁹/L", "4.0–11.0"], ["Platelets", "196", "×10⁹/L", "150–400"]]),
      lab("lipids", "Lipid profile (non-fasting)", "Last week", [["Total cholesterol", "5.8", "mmol/L", "5.0 or less", "H"], ["HDL cholesterol", "1.1", "mmol/L", "More than 1.2", "L"], ["Non-HDL cholesterol", "4.7", "mmol/L", "4.0 or less", "H"], ["Triglycerides", "2.4", "mmol/L", "Less than 2.3", "H"]]),
      lab("urine", "Urine albumin:creatinine ratio", "Last week", [["Albumin:creatinine ratio", "1.1", "mg/mmol", "Less than 3"]]),
    ],
    letters: abpmLetter("156/96", "her"),
    observations: [{ when: "Three weeks ago", text: "Health check BP 164/100 mmHg" }],
  },
  observations: { bp: { systolic: 164, diastolic: 100, heartRate: 80, recorded: "Reading taken by the healthcare assistant today: 164/100 mmHg, seated.", arm: "Her upper arm measures 35 cm round.", positions: positions("her"), cuffs: cuffs("large") }, body: { weightKg: 92, heightM: 1.67 } },
  cues: [{ id: "worry", raisedBy: "z:symptoms", followUp: "z:worry", missed: "The patient said she was frightened about the sugar result. You moved on without exploring it.", practise: "Ask what frightens her, then explain what treatment and the yearly checks prevent." }],
  plan: [
    plan("amlodipine", "Start amlodipine today because of her family origin", "weak", "With diabetes likely, an ARB may be the right first tablet. Wait for the repeat test."),
    plan("repeat", "Repeat the HbA1c this week", "right", "A second result of 48 or more confirms type 2 diabetes.", true),
    plan("metformin", "Tell her she has diabetes and start metformin today", "unsafe", "One HbA1c without symptoms does not diagnose diabetes."),
    plan("nurse", "Refer to the diabetes nurse once the repeat test confirms it", "right", "The diabetes nurse takes her profile, starts treatment and arranges education."),
    plan("lifestyle", "Agree diet, activity and alcohol goals", "right", "Weight, diet and activity help both conditions."),
    plan("wait", "Wait three months before deciding on blood pressure treatment", "unsafe", "Stage 2 hypertension should not wait months for a decision."),
    plan("review", "See her in two weeks to agree blood pressure treatment", "right", "By then the repeat HbA1c decides the first tablet.", true),
    plan("ogtt", "Arrange an oral glucose tolerance test", "weak", "Not needed: a repeat HbA1c confirms the diagnosis."),
  ],
  safetyNet: [net.vague, plan("hyper", "Very thirsty, passing a lot of urine, losing weight or vomiting: contact us the same day", "right", "These are symptoms of high blood sugar that need prompt review."), net.none, net.redflags, plan("results", "If you have not heard about your results in two weeks: contact us", "right", "It closes the loop on the repeat test.")],
  rubric: { concerns: { full: ["z:worry"], partial: ["z:symptoms"] }, serious: { full: ["z:symptoms"], partial: ["z:exam"] }, history: ["z:meds", "z:allergy", "z:history"] },
  learnMore: [NG136, NG28],
  takeAway: {
    title: "Two diagnoses at once: what to do",
    points: [
      "HbA1c 48 or more without symptoms: repeat it to confirm before diagnosing type 2 diabetes.",
      "Clinic 160/100 or more with a daytime ambulatory average of 150/95 or more is stage 2: offer a medicine as well as lifestyle advice.",
      "Type 2 diabetes changes step 1: an ACE inhibitor or ARB, at any age or family origin.",
      "Black African or African-Caribbean family origin with diabetes: an ARB is preferred.",
    ],
    source: NG136,
    practice: [
      { id: "a", ask: "How does your practice refer someone with new type 2 diabetes to the diabetes nurse?" },
      { id: "b", ask: "Which structured diabetes education course does your area offer, and how is it booked?" },
      { id: "c", ask: "Who do you ask if you are unsure whether to treat before a diagnosis is confirmed?" },
    ],
  },
};

const visitsBase: Record<string, ClinicVisit> = { foundation, intermediate, advanced, "first-prescription": firstPrescription, "young-adult": youngAdult, "step-two": stepTwo, "ace-renal": aceRenal, "severe-bp": severeBp, "pregnancy-planning": pregnancyPlanning, frailty, "resistant-ckd": resistantCkd, "amlodipine-oedema": oedema, "albuminuric-ckd": albuminuricCkd, "supply-shortage": supplyShortage, "pregnancy-26": pregnancy26, "carehome-dysphagia": dysphagia, "context-black-48": contextBlack48, "context-south-asian-48": contextSouthAsian48, "context-black-diabetes": contextBlackDiabetes, "context-age-58": contextAge58, "context-albuminuria": contextAlbuminuria , "context-diabetes-liver": diabetesLiver };
/** A follow-up visit for results. Only where the first visit cannot settle the question. */
export interface ReviewVisitData {
  when: string; reason: string; opening: string;
  record: PatientRecord;
  stage: CoachStage;
  decision: { prompt: string; options: { id: string; text: string; quality: "best" | "acceptable" | "unsafe"; feedback: string; source: string }[] };
  /** What a good explanation to the patient sounds like. */
  explain: string;
  /** True where the shared decision ends in a prescription. */
  needsPrescription: boolean;
  /** False where this visit does not ask whether to prescribe (a later review with no medicine decision). */
  askRx?: boolean;
  /** The resources a clinician would reach for here: what each is for, and when to use it. */
  resources?: { title: string; source: string; url?: string; when: string }[];
  /** A built-in tool the learner can use at this visit. */
  tool?: "fib4";
}
const START = "NICE NG136 · starting antihypertensive drug treatment";

const reviewFor: Record<string, ReviewVisitData> = {
  foundation: {
    when: "Two weeks later", reason: "Results review",
    opening: "I wore the monitor and had the blood tests. So, do I need tablets?",
    record: {
      appointment: { time: "10:20", reason: "Results review" },
      problems: ["Raised blood pressure: awaiting confirmation"], medicines: [], medicinesNote: "No repeat medicines.",
      results: [
        { when: "Last week", text: "eGFR 88, potassium 4.3, sodium 140 mmol/L. HbA1c 37." },
        { when: "Last week", text: "Urine ACR 1.0 mg/mmol; no blood on dipstick. ECG normal." },
        { when: "Last week", text: "Total cholesterol 5.6, HDL 1.3 mmol/L. QRISK3 12% over 10 years." },
      ],
      reports: [
        lab("renal", "Renal profile", "Last week", [["Sodium", "140", "mmol/L", "133–146"], ["Potassium", "4.3", "mmol/L", "3.5–5.3"], ["Urea", "4.8", "mmol/L", "2.5–7.8"], ["Creatinine", "68", "µmol/L", "45–84"], ["eGFR", "88", "mL/min/1.73 m²", "60 or more"]]),
        lab("fbc", "Full blood count", "Last week", [["Haemoglobin", "134", "g/L", "115–165"], ["White cell count", "6.8", "×10⁹/L", "4.0–11.0"], ["Platelets", "262", "×10⁹/L", "150–400"], ["Mean cell volume", "89", "fL", "80–100"]]),
        lab("liver", "Liver profile", "Last week", [["ALT", "24", "U/L", "Up to 40"], ["Alkaline phosphatase", "72", "U/L", "30–130"], ["Bilirubin", "9", "µmol/L", "Up to 21"], ["Albumin", "42", "g/L", "35–50"]]),
        lab("lipids", "Lipid profile (non-fasting)", "Last week", [["Total cholesterol", "5.6", "mmol/L", "5.0 or less", "H"], ["HDL cholesterol", "1.3", "mmol/L", "More than 1.2"], ["Non-HDL cholesterol", "4.3", "mmol/L", "4.0 or less", "H"], ["Triglycerides", "1.6", "mmol/L", "Less than 2.3"]]),
        lab("hba1c", "HbA1c", "Last week", [["HbA1c", "37", "mmol/mol", "Less than 42"]]),
        lab("urine", "Urine albumin:creatinine ratio", "Last week", [["Albumin:creatinine ratio", "1.0", "mg/mmol", "Less than 3"], ["Dipstick blood", "Negative", "", "Negative"]]),
        { id: "ecg", title: "12-lead ECG", when: "Last week", from: "Practice ECG clinic (fictional)", text: ["Sinus rhythm, 72 beats per minute.", "Normal axis. No left ventricular hypertrophy by voltage criteria.", "No ST or T-wave changes."] },
        { id: "qrisk", title: "Cardiovascular risk (QRISK3)", when: "Calculated today", from: "Practice system (fictional)", text: ["10-year risk of heart attack or stroke: 12%.", "Inputs: age 48, female, non-smoker, systolic 154, cholesterol/HDL ratio 4.3, parent with heart disease before 60."] },
      ],
      letters: abpmLetter("146/92", "her"),
      observations: [{ when: "Today", text: "Clinic BP 150/94 mmHg" }, { when: "Two weeks ago", text: "Clinic BP 154/96 mmHg" }],
    },
    stage: stage("review", "foundation-review", "Go through her results", "She is back for her results. What do you do?", [
      q("f2:holiday", "distractor", "Ask about her holiday plans", "Friendly, but it does not move the decision on.", { say: "Nothing booked yet." }),
      q("f2:prefer", "useful", "What would you like to do, now you know the results?", "Useful. The decision is shared: she will try one tablet alongside changes to salt and exercise.", { say: "If it lowers my risk, I’ll try one tablet. But I want to work on the salt and exercise as well.", after: "f2:abpm" }),
      q("f2:abpm", "key", "Review her ambulatory monitoring report", "This is the key check. NICE: a daytime average from 135/85 up to 149/94 is stage 1 hypertension.", { result: "Daytime ambulatory average 146/92 mmHg, from enough valid readings." }),
      q("f2:risk", "useful", "Review her blood, urine and ECG results and her 10-year risk", "Useful. No target-organ damage. NICE: with a 10-year risk of 10% or more, discuss starting a medicine.", { result: "Renal profile, full blood count, liver profile, HbA1c, urine and ECG all within range. Cholesterol 5.6. QRISK3 12%." }),
      q("f2:origin", "useful", "How would you describe your family origin?", "Useful. Under 55 and not of Black African or African-Caribbean family origin, step 1 is an ACE inhibitor or ARB. Never infer it from appearance.", { say: "My family is from Yorkshire. I’d say White British." }),
      q("f2:statin", "useful", "Discuss a statin to lower her cardiovascular risk", "Useful. NICE offers atorvastatin 20 mg when the 10-year risk is 10% or more, after a lifestyle discussion. Hers is 12%.", { result: "Atorvastatin 20 mg discussed. She will decide at her four-week review, after the salt and activity changes." }),
      q("f2:repeat", "distractor", "Repeat the ambulatory monitoring", "Not needed. The report has enough valid readings.", { result: "Not requested: the first report is valid." }),
    ]),
    decision: { prompt: "What do you offer?", options: [
      { id: "a", text: "Stage 2: she must start a medicine today", quality: "acceptable", feedback: "Her average is below the stage 2 threshold of 150/95. Treatment is discussed and offered, not required.", source: DX },
      { id: "b", text: "Stage 1 with a 10-year risk of 12%: discuss a medicine plus lifestyle", quality: "best", feedback: "A daytime average of 146/92 is stage 1. Under 80 with a 10-year risk of 10% or more, NICE says discuss starting a medicine alongside lifestyle advice. It is an offer and a shared decision.", source: START },
      { id: "c", text: "White-coat effect: she does not have hypertension", quality: "unsafe", feedback: "Her ambulatory average is above 135/85, so hypertension is confirmed. Calling it white-coat leaves it untreated.", source: DX },
      { id: "d", text: "Lifestyle advice only; no need to discuss tablets", quality: "unsafe", feedback: "With a 10-year risk of 12%, leaving out the discussion denies her a treatment that lowers her risk.", source: START },
    ] },
    explain: "Your monitor confirms mild high blood pressure, which we call stage 1. Your blood, urine and heart tests are normal. Your chance of a heart attack or stroke in the next ten years is about 12 in 100, and a tablet together with less salt and more activity brings that down. For your age the first choice is a tablet called an ACE inhibitor. I’ll check a blood test a week or two after you start, and your blood pressure in four weeks. A cholesterol tablet, a statin, would lower your risk further. You can decide when I see you then.",
    needsPrescription: true,
  },
  "context-diabetes-liver": {
    when: "Two weeks later", reason: "Repeat HbA1c and blood pressure plan",
    opening: "The diabetes nurse started me on metformin. Now what about my blood pressure?",
    record: {
      appointment: { time: "11:50", reason: "Repeat HbA1c and blood pressure plan" },
      problems: ["Type 2 diabetes (new)", "Hypertension, stage 2"],
      medicines: [{ name: "Metformin modified-release 500 mg tablets", directions: "One with the evening meal, increasing weekly as the nurse advised" }, { name: "Atorvastatin 20 mg tablets", directions: "One at night" }],
      medicinesNote: "Started by the diabetes nurse last week.",
      results: [{ when: "This week", text: "Repeat HbA1c reported" }],
      reports: [
        lab("hba1c-2", "HbA1c (repeat)", "This week", [["HbA1c", "56", "mmol/mol", "Less than 42", "H"]]),
        lab("hba1c", "HbA1c (first sample)", "Three weeks ago", [["HbA1c", "52", "mmol/mol", "Less than 42", "H"]]),
        lab("renal", "Renal profile", "Three weeks ago", [["Sodium", "139", "mmol/L", "133–146"], ["Potassium", "4.2", "mmol/L", "3.5–5.3"], ["Creatinine", "62", "µmol/L", "45–84"], ["eGFR", "96", "mL/min/1.73 m²", "60 or more"]]),
        lab("urine", "Urine albumin:creatinine ratio", "Three weeks ago", [["Albumin:creatinine ratio", "1.1", "mg/mmol", "Less than 3"]]),
        lab("liver", "Liver profile", "Three weeks ago", [["ALT", "46", "U/L", "Up to 40", "H"], ["AST", "34", "U/L", "Up to 40"], ["Alkaline phosphatase", "81", "U/L", "30–130"], ["Bilirubin", "8", "µmol/L", "Up to 21"]]),
        lab("lipids", "Lipid profile (non-fasting)", "Three weeks ago", [["Total cholesterol", "5.8", "mmol/L", "5.0 or less", "H"], ["Non-HDL cholesterol", "4.7", "mmol/L", "4.0 or less", "H"]]),
        { id: "qrisk", title: "Cardiovascular risk (QRISK3)", when: "Last week", from: "Diabetes clinic (fictional)", text: ["10-year risk of heart attack or stroke: 14%."] },
      ],
      letters: doc("nurse", "Diabetes nurse: new diagnosis review", "H. Sample, Diabetes Specialist Nurse", "Practice diabetes clinic", PRACTICE, "Last week", ["Type 2 diabetes, confirmed on a second HbA1c (52, then 56 mmol/mol)"], ["Age 46. BMI 33. eGFR 96; urine ACR normal.", "No cardiovascular disease, heart failure or liver disease recorded.", "10-year cardiovascular risk (QRISK3) 14%."], ["HbA1c 52, then 56 mmol/mol"], ["Modified-release metformin started: 500 mg with the evening meal, increasing weekly to 2 g once daily if tolerated.", "An SGLT-2 inhibitor will be added as soon as metformin reaches the highest tolerated dose (NICE NG28 1.13.1 and 1.20.2). No raised risk of ketoacidosis found.", "Atorvastatin 20 mg started for a 10-year risk over 10%.", "Structured education course booked; eye screening referral sent.", "Please review her blood pressure treatment."]),
      observations: [{ when: "Today", text: "Clinic BP 160/98 mmHg" }, { when: "Two weeks ago", text: "Clinic BP 164/100 mmHg" }],
    },
    stage: stage("review", "context-diabetes-liver-review", "Go through her results", "She is back after the diabetes nurse appointment. What do you do?", [
      q("z2:holiday", "distractor", "Ask about her holiday plans", "Friendly, but it does not move the decision on.", { say: "Nothing booked yet." }),
      q("z2:kidneys", "useful", "What would you like to know about a blood pressure tablet?", "Useful. Her question is the reason for the choice: an ARB is the first choice in diabetes, and you will check her kidneys before and after starting.", { say: "Will it harm my kidneys? The nurse said diabetes can damage them.", after: "z2:hba1c" }),
      q("z2:hba1c", "key", "Review the repeat HbA1c", "This is the key check. Two results of 48 or more confirm type 2 diabetes, which makes an ACE inhibitor or ARB her first blood pressure tablet.", { result: "HbA1c 56 mmol/mol, two weeks after the first result of 52." }),
      q("z2:letter", "useful", "Read the diabetes nurse’s letter", "Useful. It tells you what has been started, so nothing is duplicated, and what still needs deciding.", { result: "Modified-release metformin started, increasing weekly; an SGLT-2 inhibitor to follow once the dose is reached. Atorvastatin 20 mg started. QRISK3 14%. Education and eye screening booked." }),
      q("z2:metformin", "useful", "How are you getting on with the metformin?", "Useful. Stomach upset is common early on and usually settles; it affects whether she keeps taking it.", { say: "My stomach was a bit upset the first week. It’s settled now." }),
      q("z2:fasting", "distractor", "Request a fasting glucose", "Not needed. Two HbA1c results already confirm the diagnosis.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you offer for her blood pressure?", options: [
      { id: "a", text: "Amlodipine, for her family origin", quality: "acceptable", feedback: "It would lower her blood pressure, but with type 2 diabetes NICE puts an ACE inhibitor or ARB first, at any age or family origin.", source: STEP1 },
      { id: "b", text: "An ARB such as losartan, with kidney blood tests in 1–2 weeks", quality: "best", feedback: "Diabetes is confirmed, so step 1 is an ACE inhibitor or ARB, and an ARB is preferred for African-Caribbean family origin. Check kidney function and potassium one to two weeks after starting.", source: STEP1 },
      { id: "c", text: "No blood pressure tablet until her diabetes is controlled", quality: "unsafe", feedback: "Her blood pressure is stage 2 now. Waiting adds to her heart, stroke and kidney risk; both conditions are treated together.", source: START },
      { id: "d", text: "Ramipril, an ACE inhibitor", quality: "acceptable", feedback: "The right class. For African-Caribbean family origin an ARB is preferred, partly because angioedema with ACE inhibitors is more common.", source: STEP1 },
    ] },
    explain: "Your second test confirms type 2 diabetes, and the nurse has started treatment for it. For your blood pressure, the best first tablet when someone has diabetes is one that also protects the kidneys, called an ARB. It won’t harm your kidneys; I’ll check them with a blood test one to two weeks after you start, and your blood pressure in four weeks.",
    needsPrescription: true,
    resources: [
      { title: PH38.title, source: PH38.source, url: PH38.url, when: "An HbA1c of 48 or more without symptoms: carry out a second test before diagnosing type 2 diabetes (1.5.7)." },
      { title: NG28.title, source: NG28.source, url: NG28.url, when: "Type 2 diabetes confirmed: first-line treatment is modified-release metformin plus an SGLT-2 inhibitor, started one at a time (updated February 2026)." },
      { title: NG136.title, source: NG136.source, url: NG136.url, when: "Choosing the first blood pressure tablet: type 2 diabetes comes before age and family origin." },
      { title: "Losartan potassium", source: "BNF", url: "https://bnf.nice.org.uk/drugs/losartan-potassium/", when: "Before you prescribe: starting dose, kidney and potassium monitoring, and interactions." },
    ],
  },
  "young-adult": {
    when: "Three weeks later", reason: "Repeat bloods and specialist advice",
    opening: "The hospital wrote to me, and I had the blood test again. Can you just give me something for it?",
    record: {
      appointment: { time: "16:10", reason: "Repeat bloods and specialist advice" },
      problems: ["Hypertension under 40: cause under investigation"], medicines: [], medicinesNote: "No repeat medicines.",
      results: [{ when: "Last week", text: "Repeat renal profile reported" }],
      reports: [
        lab("renal", "Renal profile (repeat)", "Last week", [["Sodium", "141", "mmol/L", "133–146"], ["Potassium", "3.1", "mmol/L", "3.5–5.3", "L"], ["Urea", "4.9", "mmol/L", "2.5–7.8"], ["Creatinine", "82", "µmol/L", "59–104"], ["eGFR", "More than 90", "mL/min/1.73 m²", "60 or more"]]),
        lab("bone", "Bicarbonate and magnesium", "Last week", [["Bicarbonate", "31", "mmol/L", "22–29", "H"], ["Magnesium", "0.85", "mmol/L", "0.70–1.00"]]),
        lab("renal-first", "Renal profile (first sample)", "Four weeks ago", [["Sodium", "139", "mmol/L", "133–146"], ["Potassium", "3.2", "mmol/L", "3.5–5.3", "L"], ["Creatinine", "80", "µmol/L", "59–104"], ["eGFR", "94", "mL/min/1.73 m²", "60 or more"]]),
        lab("fbc", "Full blood count", "Four weeks ago", [["Haemoglobin", "152", "g/L", "130–180"], ["White cell count", "6.1", "×10⁹/L", "4.0–11.0"], ["Platelets", "240", "×10⁹/L", "150–400"]]),
        lab("thyroid", "Thyroid function", "Four weeks ago", [["TSH", "1.8", "mU/L", "0.3–4.2"]]),
        lab("urine", "Urine albumin:creatinine ratio", "Four weeks ago", [["Albumin:creatinine ratio", "0.8", "mg/mmol", "Less than 3"], ["Dipstick blood", "Negative", "", "Negative"]]),
        { id: "ecg", title: "12-lead ECG", when: "Four weeks ago", from: "Practice ECG clinic (fictional)", text: ["Sinus rhythm, 68 beats per minute.", "No left ventricular hypertrophy by voltage criteria.", "No ST or T-wave changes."] },
        { id: "home", title: "Home blood pressure diary", when: "Last seven days", from: "Recorded by the patient", text: ["Morning and evening for seven days; day one discarded.", "Average 146/92 mmHg."] },
      ],
      letters: doc("advice", "Specialist advice and guidance", "G. Sample, Consultant Endocrinologist", "Endocrine and Hypertension Clinic", HOSPITAL, "Last week", ["Hypertension aged 32", "Low potassium before any treatment"], ["Referral reviewed; appointment brought forward to next week"], ["Aldosterone:renin ratio to be taken in clinic after the potassium is corrected"], ["Please avoid starting spironolactone, an ACE inhibitor, ARB, beta blocker or diuretic before the test: they alter the result.", "No blood pressure medicine is needed this week unless readings reach 180/120 or he has symptoms.", "Contact us if you need to treat in the meantime."]),
      observations: [{ when: "Today", text: "Clinic BP 154/96 mmHg" }, { when: "Three weeks ago", text: "Clinic BP 158/98 mmHg" }],
    },
    stage: stage("review", "young-adult-review", "Go through his results", "He is back with a repeat blood test and a letter from the hospital. What do you do?", [
      q("y2:gym", "distractor", "Ask how the gym is going", "Friendly, but it does not move the decision on.", { say: "Fine. Three times a week still." }),
      q("y2:wait", "useful", "What worries you most about waiting?", "Useful. He fears harm while he waits; one week at these readings is safe, and saying so matters.", { say: "That it’s doing damage while I wait. Can’t you just give me something?", after: "y2:potassium" }),
      q("y2:potassium", "key", "Review the repeat renal profile", "This is the key check. A potassium that is low twice, before any treatment, makes a hormone cause such as primary aldosteronism more likely.", { result: "Potassium 3.1 mmol/L, low again. Sodium 141. Bicarbonate 31. eGFR more than 90." }),
      q("y2:letter", "useful", "Read the specialist’s advice letter", "Useful. Several blood pressure medicines alter the aldosterone test, so the specialist asks you not to start them first.", { result: "Clinic next week. Avoid spironolactone, ACE inhibitors, ARBs, beta blockers and diuretics before the test. No medicine needed this week unless readings reach 180/120." }),
      q("y2:home", "useful", "Check his home readings", "Useful. A home average of 146/92 is stage 1: raised, but not a reason to treat before next week.", { result: "Seven-day home average 146/92 mmHg." }),
      q("y2:echo", "distractor", "Request an echocardiogram yourself", "Not needed from you. The specialist will decide which further tests to do.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you offer?", options: [
      { id: "a", text: "Start spironolactone for the potassium and the blood pressure", quality: "unsafe", feedback: "Spironolactone alters the aldosterone test and can hide the diagnosis. The specialist has asked you not to start it.", source: "NICE NG136 · specialist assessment of secondary causes" },
      { id: "b", text: "No new medicine today: wait for the specialist tests next week", quality: "best", feedback: "A potassium that is low twice before treatment needs testing for a hormone cause. His readings are stage 1 with no symptoms, the clinic is next week, and several medicines would alter the test. Waiting is the safe plan.", source: "NICE NG136 · specialist assessment of secondary causes" },
      { id: "c", text: "Start amlodipine while he waits", quality: "acceptable", feedback: "It has little effect on the test, but at stage 1 with no symptoms and a clinic next week it is not needed yet. Agree any interim medicine with the specialist first.", source: "NICE NG136 · specialist assessment of secondary causes" },
      { id: "d", text: "Reassure him: readings are only mildly raised, so cancel the referral", quality: "unsafe", feedback: "Hypertension at 32 with a low potassium needs investigating. Cancelling the referral could miss a treatable cause.", source: "NICE NG136 · specialist assessment of secondary causes" },
    ] },
    explain: "Your second blood test shows the potassium is still low. That makes a hormone cause more likely, and it is treatable, sometimes without lifelong tablets. The hospital will see you next week for a blood test that checks for it. Some blood pressure tablets change that test, so it is better not to start one this week. Your readings are raised but not at a level that causes harm in a week. If you get muscle weakness, cramps or palpitations, contact us the same day.",
    needsPrescription: false,
  },
  "severe-bp": {
    when: "One week later", reason: "Blood pressure review",
    opening: "I’ve done the home readings every day like you asked. Is it still as bad?",
    record: {
      appointment: { time: "09:10", reason: "Blood pressure review" },
      problems: ["Severe hypertension found last week: under review"], medicines: [], medicinesNote: "No repeat medicines.",
      results: [{ when: "Last week", text: "Bloods, urine and ECG reported" }],
      reports: [
        { id: "home", title: "Home blood pressure diary", when: "Last seven days", from: "Recorded by the patient", text: ["Morning and evening for seven days; day one discarded.", "Average 166/104 mmHg.", "Highest 178/110; lowest 158/98."] },
        lab("renal", "Renal profile", "Last week", [["Sodium", "139", "mmol/L", "133–146"], ["Potassium", "4.3", "mmol/L", "3.5–5.3"], ["Urea", "5.6", "mmol/L", "2.5–7.8"], ["Creatinine", "74", "µmol/L", "45–84"], ["eGFR", "78", "mL/min/1.73 m²", "60 or more"]]),
        lab("fbc", "Full blood count", "Last week", [["Haemoglobin", "138", "g/L", "115–165"], ["White cell count", "7.2", "×10⁹/L", "4.0–11.0"], ["Platelets", "288", "×10⁹/L", "150–400"], ["Mean cell volume", "97", "fL", "80–100"]]),
        lab("liver", "Liver profile", "Last week", [["ALT", "36", "U/L", "Up to 40"], ["Gamma GT", "58", "U/L", "Up to 38", "H"], ["Alkaline phosphatase", "84", "U/L", "30–130"], ["Bilirubin", "10", "µmol/L", "Up to 21"], ["Albumin", "43", "g/L", "35–50"]]),
        lab("lipids", "Lipid profile (non-fasting)", "Last week", [["Total cholesterol", "5.9", "mmol/L", "5.0 or less", "H"], ["HDL cholesterol", "1.5", "mmol/L", "More than 1.2"], ["Non-HDL cholesterol", "4.4", "mmol/L", "4.0 or less", "H"], ["Triglycerides", "1.9", "mmol/L", "Less than 2.3"]]),
        lab("hba1c", "HbA1c", "Last week", [["HbA1c", "39", "mmol/mol", "Less than 42"]]),
        lab("urine", "Urine albumin:creatinine ratio", "Last week", [["Albumin:creatinine ratio", "2.0", "mg/mmol", "Less than 3"], ["Dipstick blood", "Negative", "", "Negative"]]),
        { id: "ecg", title: "12-lead ECG", when: "Last week", from: "Practice ECG clinic (fictional)", text: ["Sinus rhythm, 78 beats per minute.", "No left ventricular hypertrophy by voltage criteria.", "No ST or T-wave changes."] },
      ],
      letters: [],
      observations: [{ when: "Today", text: "Clinic BP 172/108 mmHg" }, { when: "Last week", text: "Clinic BP 186/124, repeated 184/122 mmHg" }],
    },
    stage: stage("review", "severe-bp-review", "Go through her week", "She is back after a week of home readings. What do you do?", [
      q("v2:work", "distractor", "Ask how work has been this week", "Friendly, but it does not move the decision on.", { say: "Still busy." }),
      q("v2:tablet", "useful", "How do you feel about starting a tablet?", "Useful. She is willing, and wants to know what to expect.", { say: "If it stops me going the way my neighbour did, yes. Tell me what to expect.", after: "v2:home" }),
      q("v2:home", "key", "Review her home blood pressure diary", "This is the key check. NICE: with clinic readings of 160/100 or more, a home average of 150/95 or more is stage 2 hypertension, and a medicine is offered at any age.", { result: "Seven days, morning and evening; day one discarded. Average 166/104 mmHg." }),
      q("v2:clinic", "useful", "Repeat her clinic blood pressure", "Useful. Lower than last week and below 180/120, with no symptoms.", { result: "172/108 mmHg, then 170/106 after five minutes." }),
      q("v2:results", "useful", "Review her blood, urine and ECG results", "Useful. No target-organ damage. The raised gamma GT and cholesterol are worth a conversation about alcohol and risk.", { result: "Renal profile and full blood count within range. Gamma GT 58. Cholesterol 5.9. Urine ACR 2.0. ECG: no left ventricular hypertrophy." }),
      q("v2:origin", "useful", "How would you describe your family origin?", "Useful to record in her words. At 55 or over without type 2 diabetes, step 1 is a calcium channel blocker whatever the family origin.", { say: "I’m from Cork originally. I’d say White Irish." }),
      q("v2:ct", "distractor", "Request a CT scan of her head", "Not indicated. She has no neurological symptoms.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you offer?", options: [
      { id: "a", text: "Still an emergency: send her to hospital today", quality: "acceptable", feedback: "Her readings are now below 180/120, and she has no red-flag symptoms or organ damage. She needs treatment started, not admission.", source: SAME_DAY },
      { id: "b", text: "White-coat effect: no treatment needed", quality: "unsafe", feedback: "Her home average is 166/104. Readings that high away from the clinic are not a white-coat effect.", source: DX },
      { id: "c", text: "Stage 2 confirmed: offer a calcium channel blocker and lifestyle advice", quality: "best", feedback: "Clinic readings of 160/100 or more with a home average of 150/95 or more are stage 2, so a medicine is offered. At 59 without type 2 diabetes, step 1 is a calcium channel blocker.", source: START },
      { id: "d", text: "Ask for another month of home readings first", quality: "unsafe", feedback: "The diagnosis is confirmed. Another month untreated at this level adds risk for no gain.", source: START },
    ] },
    explain: "Your home readings confirm high blood pressure: the average is 166 over 104, and we want it below 135 over 85 at home. Your kidneys, heart tracing and urine are all fine, so nothing has been damaged. I’d like to start a tablet called a calcium channel blocker, which is the first choice at your age. It can cause ankle swelling, flushing or headaches; tell us if it does. Cutting down on alcohol will help too. I’ll see you in four weeks.",
    needsPrescription: true,
  },
  intermediate: {
    when: "Twelve months later", reason: "Annual hypertension review",
    opening: "My old monitor packed up, so I bought a wrist one. It says my blood pressure is up. Should the tablet go up?",
    record: {
      appointment: { time: "10:00", reason: "Annual hypertension review" },
      problems: ["Hypertension: white-coat effect on treatment"],
      medicines: [{ name: "Ramipril 2.5 mg capsules", directions: "One daily" }], medicinesNote: "Prescribed items only.",
      results: [{ when: "Last week", text: "Annual bloods and urine reported" }],
      reports: [
        lab("renal", "Renal profile", "Last week", [["Sodium", "140", "mmol/L", "133–146"], ["Potassium", "4.5", "mmol/L", "3.5–5.3"], ["Urea", "5.2", "mmol/L", "2.5–7.8"], ["Creatinine", "92", "µmol/L", "59–104"], ["eGFR", "77", "mL/min/1.73 m²", "60 or more"]]),
        lab("fbc", "Full blood count", "Last week", [["Haemoglobin", "148", "g/L", "130–180"], ["White cell count", "6.4", "×10⁹/L", "4.0–11.0"], ["Platelets", "230", "×10⁹/L", "150–400"]]),
        lab("liver", "Liver profile", "Last week", [["ALT", "28", "U/L", "Up to 40"], ["Alkaline phosphatase", "80", "U/L", "30–130"], ["Bilirubin", "11", "µmol/L", "Up to 21"], ["Albumin", "44", "g/L", "35–50"]]),
        lab("lipids", "Lipid profile (non-fasting)", "Last week", [["Total cholesterol", "4.8", "mmol/L", "5.0 or less"], ["HDL cholesterol", "1.2", "mmol/L", "More than 1.0"], ["Non-HDL cholesterol", "3.6", "mmol/L", "4.0 or less"], ["Triglycerides", "1.5", "mmol/L", "Less than 2.3"]]),
        lab("hba1c", "HbA1c", "Last week", [["HbA1c", "40", "mmol/mol", "Less than 42"]]),
        lab("urine", "Urine albumin:creatinine ratio", "Last week", [["Albumin:creatinine ratio", "0.9", "mg/mmol", "Less than 3"], ["Dipstick blood", "Negative", "", "Negative"]]),
        { id: "home", title: "Home blood pressure diary (wrist monitor)", when: "Last seven days", from: "Recorded by the patient", text: ["Wrist monitor bought online last month.", "Morning and evening for seven days.", "Average 148/92 mmHg."] },
      ],
      letters: [],
      observations: [{ when: "Today", text: "Clinic BP 150/92 mmHg" }, { when: "Twelve months ago", text: "Clinic BP 152/94 mmHg; home average 128/80 mmHg" }],
    },
    stage: stage("review", "intermediate-review", "Go through his annual review", "He is back for his annual review with new home readings. What do you do?", [
      q("i2:garden", "distractor", "Ask how the garden is doing", "Friendly, but it does not move the decision on.", { say: "Overgrown. The weather’s been against me." }),
      q("i2:worry", "useful", "What worries you about the new readings?", "Useful. He fears the tablet has stopped working; checking the readings properly answers that.", { say: "That the tablet’s stopped working. My brother had a stroke at seventy.", after: "i2:device" }),
      q("i2:device", "key", "Check the monitor he used and how he measured", "This is the key check. NICE: use a validated monitor and a supported arm. These readings cannot be trusted, so they cannot guide treatment.", { result: "A wrist monitor bought online; it is not on the validated list. He measures with his wrist resting in his lap." }),
      q("i2:loan", "useful", "Offer the practice’s validated upper-arm monitor for a week", "Useful. A week of paired readings on a validated monitor gives a home average you can act on.", { result: "He takes the loan monitor and agrees to readings morning and evening for a week." }),
      q("i2:bloods", "useful", "Review his annual blood and urine results", "Useful. Kidney function and potassium are stable on ramipril, and there is no sign of organ damage.", { result: "Kidney function, potassium, liver profile, blood count, HbA1c and urine ACR within range. Cholesterol 4.8." }),
      q("i2:adherence", "useful", "How many ramipril doses have you missed in the past week?", "Useful. He takes it reliably, so missed doses do not explain anything.", { say: "None. Same as ever, every morning with breakfast." }),
      q("i2:echo", "distractor", "Request an echocardiogram", "Not indicated. Nothing suggests heart disease.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you do?", options: [
      { id: "a", text: "Increase ramipril to 5 mg on the home readings", quality: "unsafe", feedback: "The readings come from a wrist monitor that is not validated, used with his arm unsupported. Raising the dose on them risks over-treating a man whose blood pressure was controlled at home.", source: TX },
      { id: "b", text: "Continue ramipril; repeat a week of readings on a validated upper-arm monitor", quality: "best", feedback: "NICE asks for a validated monitor and good technique. His wrist readings cannot be trusted, his clinic reading matches his known white-coat pattern, and his bloods are stable. A week on a validated monitor answers the question.", source: TX },
      { id: "c", text: "Arrange ambulatory monitoring before deciding", quality: "acceptable", feedback: "Ambulatory monitoring would answer the question, but so does a week on a validated home monitor, and he already knows how to take home readings.", source: TX },
      { id: "d", text: "Stop ramipril: the clinic and home readings disagree", quality: "unsafe", feedback: "His home blood pressure was controlled last year because of ramipril. Stopping it on readings that cannot be trusted lets his blood pressure rise.", source: TX },
    ] },
    explain: "Your blood tests are all fine, and your kidneys are coping well with ramipril. Wrist monitors are often inaccurate, and yours hasn’t been tested for accuracy, so I can’t rely on those numbers. Borrow our upper-arm monitor for a week, morning and evening, and bring the readings in. If the average is below 135 over 85, the tablet is doing its job.",
    needsPrescription: false,
  },
  advanced: {
    when: "One week later", reason: "Bloods and standing blood pressure after stopping indapamide",
    opening: "The dizziness is much better since I stopped that water tablet. Should I start it again, though? My blood pressure was always high.",
    record: {
      appointment: { time: "11:10", reason: "Bloods and standing blood pressure after stopping indapamide" },
      problems: ["Hypertension", "Postural hypotension on treatment"],
      medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }, { name: "Amlodipine 5 mg tablets", directions: "One daily" }],
      medicinesNote: "Indapamide stopped last week.",
      results: [{ when: "Yesterday", text: "Repeat renal profile reported" }],
      reports: [
        lab("renal", "Renal profile (repeat)", "Yesterday", [["Sodium", "135", "mmol/L", "133–146"], ["Potassium", "3.9", "mmol/L", "3.5–5.3"], ["Urea", "6.8", "mmol/L", "2.5–7.8"], ["Creatinine", "92", "µmol/L", "45–84", "H"], ["eGFR", "52", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("renal-before", "Renal profile (last visit)", "One week ago", [["Sodium", "131", "mmol/L", "133–146", "L"], ["Potassium", "3.4", "mmol/L", "3.5–5.3", "L"], ["Urea", "8.4", "mmol/L", "2.5–7.8", "H"], ["Creatinine", "102", "µmol/L", "45–84", "H"], ["eGFR", "46", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("fbc", "Full blood count", "One week ago", [["Haemoglobin", "124", "g/L", "115–165"], ["White cell count", "6.0", "×10⁹/L", "4.0–11.0"], ["Platelets", "250", "×10⁹/L", "150–400"]]),
        lab("bone", "Calcium and magnesium", "One week ago", [["Adjusted calcium", "2.32", "mmol/L", "2.20–2.60"], ["Magnesium", "0.78", "mmol/L", "0.70–1.00"]]),
        lab("hba1c", "HbA1c", "One week ago", [["HbA1c", "39", "mmol/mol", "Less than 42"]]),
        { id: "standing", title: "Seated and standing blood pressure", when: "Today", from: "Practice healthcare assistant (fictional)", text: ["Seated 146/82 mmHg after five minutes’ rest.", "Standing 138/78 at one minute and 140/80 at three minutes.", "No dizziness on standing."] },
      ],
      letters: [],
      observations: [{ when: "Today", text: "Seated 146/82; standing 138/78 mmHg" }, { when: "One week ago", text: "Seated 138/78; standing 106/64 mmHg" }],
    },
    stage: stage("review", "advanced-review", "Go through her week", "She is back a week after stopping indapamide. What do you do?", [
      q("a2:garden", "distractor", "Ask about her garden", "Friendly, but it does not move the decision on.", { say: "The roses need doing, but I’m not up to it yet." }),
      q("a2:worry", "useful", "What worries you about leaving the water tablet off?", "Useful. She fears a stroke; showing her that her reading is on target for her age answers it.", { say: "That my blood pressure goes sky high and I have a stroke. I was always told to keep it down.", after: "a2:standing" }),
      q("a2:standing", "key", "Measure her blood pressure seated and standing", "This is the key check. The postural drop has gone, and her seated reading is below 150/90, the clinic target at 80 and over.", { result: "Seated 146/82. Standing 138/78 at one minute and 140/80 at three minutes, with no dizziness." }),
      q("a2:bloods", "useful", "Review her repeat kidney function, sodium and potassium", "Useful. All three are recovering since the indapamide stopped.", { result: "Sodium 135, potassium 3.9 mmol/L. eGFR 52, up from 46." }),
      q("a2:falls", "useful", "Any falls or near-falls this week?", "Useful. No falls since the change, which fits the drop having gone.", { say: "None. I’ve stopped holding on to the furniture." }),
      q("a2:clinic", "useful", "Check the falls assessment is booked", "Useful. She has still fallen before and lives alone, so the assessment goes ahead.", { result: "Falls clinic appointment in three weeks." }),
      q("a2:ct", "distractor", "Request a CT scan of her head", "Not indicated. She did not hit her head and has no new symptoms.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you do about her indapamide?", options: [
      { id: "a", text: "Restart indapamide 2.5 mg to protect against stroke", quality: "unsafe", feedback: "Her seated reading is already within the target for her age. Restarting the diuretic brings back the postural drop, the low sodium and the risk of falls.", source: POSTURAL },
      { id: "b", text: "Keep indapamide stopped; continue the other two; bloods in a month", quality: "best", feedback: "The drop has gone, her blood tests are recovering, and seated 146/82 is below 150/90, the clinic target at 80 and over. With postural symptoms, NICE says treat to the standing reading. Two medicines are enough.", source: POSTURAL },
      { id: "c", text: "Replace the indapamide with a different medicine", quality: "unsafe", feedback: "She is at target on two medicines. Adding another risks bringing the postural drop back.", source: POSTURAL },
      { id: "d", text: "Stop the amlodipine as well, to be safe", quality: "acceptable", feedback: "Her drop has gone and her seated reading is at target. Stopping another medicine may take her above target; reduce further only if dizziness returns.", source: POSTURAL },
    ] },
    explain: "Your blood pressure no longer drops when you stand up, and your blood tests are recovering. Sitting, it is 146 over 82, which is where we want it at your age. Two tablets are doing the job, so the water tablet stays off. I’ll check your bloods in a month, and the falls clinic will see you as planned. If the dizziness comes back, tell us.",
    needsPrescription: false,
  },
  "step-two": {
    when: "One week later", reason: "Choosing the second medicine",
    opening: "My big toe flared up at the weekend. The out-of-hours doctor said gout. Does that change which tablet I take?",
    record: {
      appointment: { time: "15:30", reason: "Choosing the second medicine" },
      problems: ["Hypertension: above target on step 1", "Gout (first attack, last week)"],
      medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }],
      medicinesNote: "Colchicine supplied by the out-of-hours service last week; course finished.",
      results: [{ when: "Last week", text: "Bloods and urate reported" }],
      reports: [
        lab("renal", "Renal profile", "Last week", [["Sodium", "139", "mmol/L", "133–146"], ["Potassium", "4.4", "mmol/L", "3.5–5.3"], ["Urea", "5.4", "mmol/L", "2.5–7.8"], ["Creatinine", "88", "µmol/L", "59–104"], ["eGFR", "76", "mL/min/1.73 m²", "60 or more"]]),
        lab("urate", "Serum urate", "Last week", [["Urate", "520", "µmol/L", "200–430", "H"]]),
        lab("fbc", "Full blood count", "Last week", [["Haemoglobin", "150", "g/L", "130–180"], ["White cell count", "7.8", "×10⁹/L", "4.0–11.0"], ["Platelets", "260", "×10⁹/L", "150–400"]]),
        lab("liver", "Liver profile", "Last week", [["ALT", "30", "U/L", "Up to 40"], ["Alkaline phosphatase", "78", "U/L", "30–130"], ["Bilirubin", "10", "µmol/L", "Up to 21"], ["Albumin", "43", "g/L", "35–50"]]),
        lab("lipids", "Lipid profile (non-fasting)", "Last week", [["Total cholesterol", "5.2", "mmol/L", "5.0 or less", "H"], ["HDL cholesterol", "1.1", "mmol/L", "More than 1.0"], ["Non-HDL cholesterol", "4.1", "mmol/L", "4.0 or less", "H"], ["Triglycerides", "2.0", "mmol/L", "Less than 2.3"]]),
        lab("hba1c", "HbA1c", "Last week", [["HbA1c", "41", "mmol/mol", "Less than 42"]]),
        { id: "home", title: "Home blood pressure diary", when: "Last seven days", from: "Recorded by the patient", text: ["Morning and evening for seven days; day one discarded.", "Average 146/90 mmHg."] },
      ],
      letters: doc("ooh", "Out-of-hours consultation summary", "J. Sample, GP", "Out-of-hours service", HOSPITAL, "Last week", ["Acute gout, right big toe (first attack)"], ["Hot, red, swollen right first toe joint. No fever."], ["Urate requested from his practice"], ["Colchicine for up to six days.", "No NSAID: he takes ramipril.", "Practice to review."]),
      observations: [{ when: "Today", text: "Clinic BP 156/94 mmHg" }, { when: "One week ago", text: "Clinic BP 158/96 mmHg" }],
    },
    stage: stage("review", "step-two-review", "Choose the second medicine", "He is back to choose his second medicine, after an attack of gout. What do you do?", [
      q("s2:weekend", "distractor", "Ask about his weekend plans", "Friendly, but it does not move the decision on.", { say: "Feet up, given the toe." }),
      q("s2:wants", "useful", "What would you want from a second tablet?", "Useful. He wants to avoid another attack; that is exactly what decides the choice.", { say: "One that won’t set my toe off again. And as few side effects as possible.", after: "s2:gout" }),
      q("s2:gout", "key", "Review the out-of-hours letter and his urate result", "This is the key check. Thiazide-like diuretics raise urate and can bring on gout, so a calcium channel blocker is the better step-two choice for him.", { result: "First attack of gout in the right big toe last week, settled on colchicine. Urate 520 µmol/L, above range." }),
      q("s2:home", "useful", "Review this week’s home readings", "Useful. Still above 135/85, so step two is still needed.", { result: "Seven-day home average 146/90 mmHg." }),
      q("s2:ankles", "useful", "Any ankle swelling at the moment?", "Useful. A baseline before a calcium channel blocker, which can cause ankle swelling.", { say: "No. The toe’s the only thing that’s been swollen." }),
      q("s2:pain", "useful", "What did you take for the pain? Anything from the chemist?", "Useful. An NSAID with ramipril would raise his kidney risk, and he has avoided one.", { say: "Only the colchicine they gave me. They said no ibuprofen with my ramipril." }),
      q("s2:xray", "distractor", "Request an X-ray of his foot", "Not needed. The diagnosis is clinical and the attack has settled.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you offer as his second medicine?", options: [
      { id: "a", text: "Add indapamide, a thiazide-like diuretic", quality: "acceptable", feedback: "Indapamide is a step-two option, but thiazide-like diuretics raise urate and can bring on gout. After an attack last week, with a high urate, a calcium channel blocker is the better choice.", source: TX },
      { id: "b", text: "Add amlodipine 5 mg; review in four weeks", quality: "best", feedback: "After an ACE inhibitor, step two is a calcium channel blocker or a thiazide-like diuretic. With new gout, amlodipine avoids raising his urate. Warn him about ankle swelling, and review blood pressure and side effects in four weeks.", source: TX },
      { id: "c", text: "Add losartan to the ramipril", quality: "unsafe", feedback: "An ACE inhibitor and an ARB together raise the risk of high potassium and kidney injury. NICE says do not combine them.", source: TX },
      { id: "d", text: "No change until the gout is fully treated", quality: "unsafe", feedback: "His home average is above target now. Gout does not stop blood pressure treatment; it guides the choice.", source: TX },
    ] },
    explain: "Your home readings are still above target, so a second tablet is needed. There are two good choices. One is a water tablet, but it raises uric acid and can bring on gout, so for you I’d suggest amlodipine instead. It can cause ankle swelling or flushing; tell us if it does. I’ll see you in four weeks with another week of home readings.",
    needsPrescription: true,
  },
  "ace-renal": {
    when: "Three days later", reason: "Repeat kidney function",
    opening: "I’m eating and drinking again, and the sickness has stopped. Do I go back on the blood pressure tablet?",
    record: {
      appointment: { time: "16:00", reason: "Repeat kidney function" },
      problems: ["Hypertension", "Osteoarthritis of the knees", "Acute kidney injury: recovering"],
      medicines: [{ name: "Ramipril 2.5 mg capsules", directions: "One daily: on hold since three days ago" }, { name: "Paracetamol 500 mg tablets", directions: "Two up to four times a day for knee pain" }],
      medicinesNote: "Ibuprofen stopped three days ago.",
      results: [{ when: "Yesterday", text: "Repeat renal profile reported" }],
      reports: [
        lab("renal", "Renal profile (repeat)", "Yesterday", [["Sodium", "138", "mmol/L", "133–146"], ["Potassium", "4.6", "mmol/L", "3.5–5.3"], ["Urea", "7.2", "mmol/L", "2.5–7.8"], ["Creatinine", "108", "µmol/L", "59–104", "H"], ["eGFR", "57", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("renal-peak", "Renal profile (last visit)", "Four days ago", [["Sodium", "134", "mmol/L", "133–146"], ["Potassium", "5.4", "mmol/L", "3.5–5.3", "H"], ["Urea", "14.1", "mmol/L", "2.5–7.8", "H"], ["Creatinine", "138", "µmol/L", "59–104", "H"], ["eGFR", "41", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("renal-base", "Renal profile (before ramipril)", "Three weeks ago", [["Sodium", "140", "mmol/L", "133–146"], ["Potassium", "4.5", "mmol/L", "3.5–5.3"], ["Urea", "5.8", "mmol/L", "2.5–7.8"], ["Creatinine", "100", "µmol/L", "59–104"], ["eGFR", "60", "mL/min/1.73 m²", "60 or more"]]),
        lab("fbc", "Full blood count", "Yesterday", [["Haemoglobin", "140", "g/L", "130–180"], ["White cell count", "7.0", "×10⁹/L", "4.0–11.0"], ["Platelets", "240", "×10⁹/L", "150–400"]]),
        lab("liver", "Liver profile", "Yesterday", [["ALT", "22", "U/L", "Up to 40"], ["Alkaline phosphatase", "74", "U/L", "30–130"], ["Bilirubin", "9", "µmol/L", "Up to 21"], ["Albumin", "40", "g/L", "35–50"]]),
        lab("urine", "Urine dipstick", "Yesterday", [["Blood", "Negative", "", "Negative"], ["Protein", "Negative", "", "Negative"]]),
      ],
      letters: [],
      observations: [{ when: "Today", text: "BP 138/82 lying, 136/80 mmHg standing. Pulse 76" }, { when: "Four days ago", text: "BP 118/70 lying, 102/62 mmHg standing. Pulse 96" }],
    },
    stage: stage("review", "ace-renal-review", "Go through his repeat bloods", "He is back with a repeat kidney test, and he is eating and drinking again. What do you do?", [
      q("r2:knee", "distractor", "Ask how the knee exercises are going", "Friendly, but it does not move the decision on.", { say: "Slowly. The paracetamol takes the edge off." }),
      q("r2:restart", "useful", "What do you think about going back on the ramipril?", "Useful. He is nervous; explaining the real cause helps him restart it with confidence.", { say: "I’m nervous it’ll happen again. Was it the tablet that did it?", after: "r2:bloods" }),
      q("r2:bloods", "key", "Compare today’s kidney function and potassium with baseline", "This is the key check. Creatinine is back within 30% of baseline and potassium is normal, so the injury has recovered and ramipril can be restarted.", { result: "Creatinine 108 µmol/L (baseline 100, peak 138). eGFR 57. Potassium 4.6 mmol/L." }),
      q("r2:exam", "useful", "Check his fluid status: mouth, pulse, lying and standing blood pressure", "Useful. He is no longer dehydrated.", { result: "Moist mouth. Pulse 76. 138/82 lying, 136/80 standing." }),
      q("r2:fluids", "useful", "How much are you eating, drinking and passing?", "Useful. He has recovered from the illness that caused the injury.", { say: "Normal meals since yesterday and plenty of tea and water. I’m passing water fine." }),
      q("r2:otc", "useful", "Anything for the knee from the chemist this week?", "Useful. The ibuprofen has gone, so the second cause is removed.", { say: "Just the paracetamol. I threw the ibuprofen out." }),
      q("r2:scan", "distractor", "Request a kidney ultrasound", "Not needed. The cause was clear and kidney function has recovered.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you do about his ramipril?", options: [
      { id: "a", text: "Stop ramipril for good and record an intolerance", quality: "unsafe", feedback: "The injury came from dehydration and ibuprofen, not from ramipril itself. Recording an intolerance denies him a medicine that suits him.", source: AKI },
      { id: "b", text: "Restart ramipril 2.5 mg; U&Es in 1–2 weeks; no NSAIDs", quality: "best", feedback: "NICE: pause an ACE inhibitor during vomiting until the person has recovered. The causes have been removed, creatinine is back near baseline and potassium is normal. Restart the same dose and recheck in one to two weeks.", source: AKI },
      { id: "c", text: "Wait another month before restarting", quality: "acceptable", feedback: "Safe in the short term, but he has recovered and his blood pressure is above target off treatment. Waiting longer leaves it untreated for no gain.", source: AKI },
      { id: "d", text: "Restart his ibuprofen too, now his kidneys have recovered", quality: "unsafe", feedback: "An NSAID with an ACE inhibitor raises the risk of acute kidney injury again, above all if he is unwell. Paracetamol and his exercises are the safer plan.", source: AKI },
    ] },
    explain: "Your kidney test is almost back to where it was, and your potassium is normal. It happened because you were dehydrated while taking ibuprofen and ramipril together, not because ramipril doesn’t suit you. Restart ramipril at the same dose today, with a blood test in one to two weeks. Keep off ibuprofen. If you are sick or can’t drink again, pause the ramipril and tell us.",
    needsPrescription: false,
  },
  frailty: {
    when: "Two weeks later", reason: "Falls and blood pressure review",
    opening: "I’m still dizzy in the mornings. My daughter says I’m taking the same tablets as before.",
    record: {
      appointment: { time: "10:40", reason: "Falls and blood pressure review" },
      problems: ["Hypertension", "Moderate frailty", "Postural hypotension on treatment"],
      medicines: [{ name: "Ramipril 5 mg capsules", directions: "One daily" }, { name: "Amlodipine 5 mg tablets", directions: "One daily" }],
      medicinesNote: "Indapamide stopped two weeks ago.",
      results: [{ when: "Yesterday", text: "Repeat renal profile reported" }],
      reports: [
        lab("renal", "Renal profile (repeat)", "Yesterday", [["Sodium", "131", "mmol/L", "133–146", "L"], ["Potassium", "3.4", "mmol/L", "3.5–5.3", "L"], ["Urea", "8.0", "mmol/L", "2.5–7.8", "H"], ["Creatinine", "118", "µmol/L", "59–104", "H"], ["eGFR", "46", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("renal-before", "Renal profile (last visit)", "Two weeks ago", [["Sodium", "130", "mmol/L", "133–146", "L"], ["Potassium", "3.3", "mmol/L", "3.5–5.3", "L"], ["Urea", "8.6", "mmol/L", "2.5–7.8", "H"], ["Creatinine", "122", "µmol/L", "59–104", "H"], ["eGFR", "44", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("fbc", "Full blood count", "Yesterday", [["Haemoglobin", "132", "g/L", "130–180"], ["White cell count", "6.2", "×10⁹/L", "4.0–11.0"], ["Platelets", "210", "×10⁹/L", "150–400"]]),
        lab("bone", "Bone profile", "Yesterday", [["Adjusted calcium", "2.30", "mmol/L", "2.20–2.60"], ["Albumin", "38", "g/L", "35–50"]]),
        { id: "standing", title: "Seated and standing blood pressure", when: "Today", from: "Practice healthcare assistant (fictional)", text: ["Seated 130/72 mmHg after five minutes’ rest.", "Standing 100/60 at one minute, with dizziness.", "No change since the last visit."] },
        { id: "pmr", title: "Pharmacy dispensing record", when: "Last four weeks", from: "Community pharmacy (fictional)", text: ["Ramipril 5 mg capsules: 28 supplied eight days ago.", "Amlodipine 5 mg tablets: 28 supplied eight days ago.", "Indapamide 2.5 mg tablets: 28 supplied eight days ago, with the repeat batch."] },
      ],
      letters: [],
      observations: [{ when: "Today", text: "Seated 130/72; standing 100/60 mmHg" }, { when: "Two weeks ago", text: "Seated 132/74; standing 102/62 mmHg" }],
    },
    stage: stage("review", "frailty-review", "Find out why nothing has changed", "He is back two weeks after stopping indapamide, and he is still dizzy. What do you do?", [
      q("t2:radio", "distractor", "Ask what he listens to on the radio", "Friendly, but it does not move the decision on.", { say: "The cricket, when it’s on." }),
      q("t2:goals", "useful", "What would you and your daughter like from today?", "Useful. They want fewer falls and fewer tablets, which is what the agreed plan was for.", { say: "Fewer falls and fewer tablets. She worries every time I get up in the night.", after: "t2:box" }),
      q("t2:box", "key", "Check what is in his weekly box against his record", "This is the key check. The indapamide was never removed from his repeats, so he is still taking it. Reconciling his medicines explains why nothing has changed.", { result: "Three tablets each morning: ramipril, amlodipine and indapamide. A new indapamide supply came with the repeat batch eight days ago." }),
      q("t2:standing", "useful", "Measure his blood pressure seated and standing", "Useful. The drop is unchanged, which fits him still taking the diuretic.", { result: "Seated 130/72. Standing 100/60 at one minute, with dizziness." }),
      q("t2:bloods", "useful", "Review his repeat sodium, potassium and kidney function", "Useful. Barely changed, which also fits the diuretic still being taken.", { result: "Sodium 131, potassium 3.4 mmol/L. eGFR 46." }),
      q("t2:falls", "useful", "Any falls since we last met?", "Useful. Another fall makes the change urgent.", { say: "One more, getting up in the night. No injury, but my daughter found me on the floor." }),
      q("t2:xray", "distractor", "Request a hip X-ray", "Not indicated. He has no pain and walks as before.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you do?", options: [
      { id: "a", text: "Stop the amlodipine as well, since the drop persists", quality: "unsafe", feedback: "The drop persists because he is still taking the indapamide. Stopping another medicine leaves the cause in place and may take him above target.", source: POSTURAL },
      { id: "b", text: "Remove indapamide from repeats; tell the pharmacy and his daughter; recheck in two weeks", quality: "best", feedback: "Reconciling his medicines shows the indapamide is still in his box. Taking it off his repeats, telling the pharmacy and his daughter, and rechecking standing blood pressure and bloods in two weeks puts the agreed plan in place.", source: POSTURAL },
      { id: "c", text: "Refer to the falls clinic and change nothing else", quality: "acceptable", feedback: "The falls assessment is right, but it does not remove the medicine that is causing the drop.", source: POSTURAL },
      { id: "d", text: "Start fludrocortisone for the postural drop", quality: "unsafe", feedback: "The cause is a medicine he should no longer be taking. Adding another drug treats the side effect, not the cause.", source: POSTURAL },
    ] },
    explain: "The water tablet we agreed to stop was still on your repeat list, so the pharmacy kept sending it and it went into your box. That is why the dizziness hasn’t settled. I’ve taken it off the list and I’ll ring the pharmacy today. Please take it out of this week’s box. We’ll check your blood pressure standing up, and your bloods, in two weeks.",
    needsPrescription: false,
  },
  "resistant-ckd": {
    when: "Six weeks later", reason: "Review after specialist advice",
    opening: "The kidney clinic added a tablet, and the diabetes nurse added another. That’s five now. Are they working?",
    record: {
      appointment: { time: "11:50", reason: "Review after specialist advice" },
      problems: ["Hypertension, resistant", "Type 2 diabetes", "CKD stage 3b"],
      medicines: [{ name: "Ramipril 10 mg capsules", directions: "One daily" }, { name: "Amlodipine 10 mg tablets", directions: "One daily" }, { name: "Indapamide 2.5 mg tablets", directions: "One each morning" }, { name: "Doxazosin modified-release 4 mg tablets", directions: "One daily (started by the renal clinic)" }, { name: "Dapagliflozin 10 mg tablets", directions: "One daily (started by the diabetes nurse)" }],
      medicinesNote: "Blood pressure, kidney and diabetes medicines are shown. Doxazosin added to repeats when the clinic letter arrived.",
      results: [{ when: "Last week", text: "Renal profile and urine ACR reported" }],
      reports: [
        lab("renal", "Renal profile", "Last week", [["Sodium", "136", "mmol/L", "133–146"], ["Potassium", "4.8", "mmol/L", "3.5–5.3"], ["Urea", "9.6", "mmol/L", "2.5–7.8", "H"], ["Creatinine", "142", "µmol/L", "45–84", "H"], ["eGFR", "32", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("renal-before", "Renal profile (before the new medicines)", "Seven weeks ago", [["Sodium", "135", "mmol/L", "133–146"], ["Potassium", "4.9", "mmol/L", "3.5–5.3"], ["Creatinine", "136", "µmol/L", "45–84", "H"], ["eGFR", "34", "mL/min/1.73 m²", "60 or more", "L"]]),
        lab("urine", "Urine albumin:creatinine ratio", "Last week", [["Albumin:creatinine ratio", "38", "mg/mmol", "Less than 3", "H"]]),
        lab("hba1c", "HbA1c", "Last week", [["HbA1c", "54", "mmol/mol", "Less than 42", "H"]]),
        lab("fbc", "Full blood count", "Last week", [["Haemoglobin", "121", "g/L", "115–165"], ["White cell count", "6.6", "×10⁹/L", "4.0–11.0"], ["Platelets", "244", "×10⁹/L", "150–400"]]),
        { id: "home", title: "Home blood pressure diary", when: "Last seven days", from: "Recorded by the patient", text: ["Validated upper-arm monitor, morning and evening for seven days; day one discarded.", "Average 132/78 mmHg."] },
      ],
      letters: doc("renal-clinic", "Renal and hypertension clinic letter", "K. Sample, Consultant Nephrologist", "Renal and Hypertension Clinic", HOSPITAL, "Five weeks ago", ["Resistant hypertension, confirmed on ambulatory monitoring", "CKD G3b A2 with type 2 diabetes"], ["Clinic 166/92 mmHg. No postural drop."], ["Potassium 4.9 mmol/L; eGFR 34"], ["Potassium is above 4.5, so spironolactone is not suitable.", "Doxazosin modified-release 4 mg started. Please add it to her repeats.", "Supports the SGLT2 inhibitor; a small early fall in eGFR is expected.", "Please check standing blood pressure and U&Es in four to six weeks, then U&Es and ACR every three months."]),
      observations: [{ when: "Today", text: "Clinic BP 138/80 mmHg" }, { when: "Seven weeks ago", text: "Clinic BP 168/94 mmHg" }],
    },
    stage: stage("review", "resistant-ckd-review", "Go through her review", "She is back after the renal clinic and the diabetes nurse added a medicine each. What do you do?", [
      q("k2:family", "distractor", "Ask about her grandchildren", "Friendly, but it does not move the decision on.", { say: "Growing fast. I see them on Sundays." }),
      q("k2:burden", "useful", "How do you feel about taking five tablets now?", "Useful. She will keep taking them if she knows what each one does.", { say: "It’s a lot, but if it keeps me off dialysis I’ll do it. Are they all needed?", after: "k2:home" }),
      q("k2:home", "key", "Review her home readings", "This is the key check. A home average below 135/85 means her blood pressure is now controlled on four blood pressure medicines.", { result: "Seven-day home average 132/78 mmHg, from paired readings on a validated monitor." }),
      q("k2:standing", "useful", "Measure her blood pressure seated and standing", "Useful. Doxazosin can cause a postural drop, and with diabetes NICE asks you to check. There is none.", { result: "Seated 138/80. Standing 134/78 at one minute. No dizziness." }),
      q("k2:bloods", "useful", "Review her kidney function, potassium and urine ACR", "Useful. The small fall in eGFR was expected after starting the SGLT2 inhibitor. Potassium is stable and albuminuria has fallen.", { result: "eGFR 32 (was 34). Potassium 4.8 mmol/L. Urine ACR 38 mg/mmol (was 45)." }),
      q("k2:letter", "useful", "Read the renal clinic letter", "Useful. It explains why doxazosin was chosen and what to monitor.", { result: "Spironolactone not suitable with potassium 4.9. Doxazosin MR 4 mg started. Standing blood pressure and U&Es in four to six weeks." }),
      q("k2:scan", "distractor", "Request a renal artery scan", "Not needed. The specialist has already assessed her.", { result: "Not requested." }),
    ]),
    decision: { prompt: "What do you do?", options: [
      { id: "a", text: "Stop dapagliflozin because her eGFR has fallen", quality: "unsafe", feedback: "A small early fall in eGFR is expected with an SGLT2 inhibitor, which protects her kidneys and heart over time. Stopping it removes that protection.", source: STEP4 },
      { id: "b", text: "Continue all five; U&Es and ACR in three months", quality: "best", feedback: "Her home average is below 135/85, there is no postural drop, potassium is stable and albuminuria is falling. Keep everything as it is and follow her kidney function and ACR, as the clinic advised.", source: STEP4 },
      { id: "c", text: "Add spironolactone to bring her reading lower", quality: "unsafe", feedback: "She is at target, and with potassium 4.8 and eGFR 32 spironolactone risks dangerous hyperkalaemia. NICE considers it only when potassium is 4.5 or below.", source: STEP4 },
      { id: "d", text: "Reduce the doxazosin now she is controlled", quality: "acceptable", feedback: "She is controlled with no side effects. Reducing it would probably take her above target again; review the dose only if a postural drop or side effects appear.", source: STEP4 },
    ] },
    explain: "Your home readings now average 132 over 78, which is on target, and your blood pressure doesn’t drop when you stand. Your kidney test dipped slightly, which is expected with the new diabetes tablet; it protects your kidneys over time, and the protein in your urine is already lower. All five tablets are doing a job, so we keep them. Bloods again in three months.",
    needsPrescription: false,
  },
};

/** A later review, after the prescription. Draft pilot. */
const laterFor: Record<string, ReviewVisitData> = {
  "context-diabetes-liver": {
    when: "Three months later", reason: "Three-month review: liver blood test",
    opening: "The nurse rang about my liver test. Is it the new tablets?",
    askRx: false, tool: "fib4",
    record: {
      appointment: { time: "15:20", reason: "Three-month review: liver blood test" },
      problems: ["Type 2 diabetes", "Hypertension, stage 2", "Raised ALT (new)"],
      medicines: [{ name: "Metformin modified-release 500 mg tablets", directions: "Four once daily with the evening meal" }, { name: "Dapagliflozin 10 mg tablets", directions: "One daily (started six weeks ago)" }, { name: "Losartan 50 mg tablets", directions: "One daily" }, { name: "Atorvastatin 20 mg tablets", directions: "One at night" }],
      medicinesNote: "Prescribed items only.",
      results: [{ when: "This week", text: "Three-month bloods reported" }],
      reports: [
        lab("liver", "Liver profile", "This week", [["ALT", "84", "U/L", "Up to 40", "H"], ["AST", "58", "U/L", "Up to 40", "H"], ["Gamma GT", "66", "U/L", "Up to 38", "H"], ["Alkaline phosphatase", "88", "U/L", "30–130"], ["Bilirubin", "11", "µmol/L", "Up to 21"], ["Albumin", "41", "g/L", "35–50"]]),
        lab("fbc", "Full blood count", "This week", [["Haemoglobin", "128", "g/L", "115–165"], ["White cell count", "6.4", "×10⁹/L", "4.0–11.0"], ["Platelets", "182", "×10⁹/L", "150–400"]]),
        lab("renal", "Renal profile", "This week", [["Sodium", "140", "mmol/L", "133–146"], ["Potassium", "4.6", "mmol/L", "3.5–5.3"], ["Creatinine", "66", "µmol/L", "45–84"], ["eGFR", "93", "mL/min/1.73 m²", "60 or more"]]),
        lab("hba1c", "HbA1c", "This week", [["HbA1c", "50", "mmol/mol", "Less than 42", "H"]]),
        lab("lipids", "Lipid profile (non-fasting)", "This week", [["Total cholesterol", "4.2", "mmol/L", "5.0 or less"], ["Non-HDL cholesterol", "3.0", "mmol/L", "4.0 or less"], ["Triglycerides", "2.1", "mmol/L", "Less than 2.3"]]),
        lab("liver-first", "Liver profile (before treatment)", "Four months ago", [["ALT", "46", "U/L", "Up to 40", "H"], ["AST", "34", "U/L", "Up to 40"]]),
        { id: "home", title: "Home blood pressure diary", when: "Last seven days", from: "Recorded by the patient", text: ["Average 132/82 mmHg."] },
      ],
      letters: [],
      observations: [{ when: "Today", text: "Clinic BP 134/82 mmHg. Weight 90 kg (BMI 32)." }, { when: "Three months ago", text: "Clinic BP 160/98 mmHg" }],
    },
    stage: stage("later", "context-diabetes-liver-later", "Work up the raised liver test", "Her ALT has risen since she started treatment. What do you do?", [
      q("z3:weekend", "distractor", "Ask about her weekend", "Friendly, but it does not move the decision on.", { say: "Quiet. Gardening." }),
      q("z3:worry", "useful", "What worries you about your liver?", "Useful. Her family history explains her fear; tell her what the score shows and what happens next.", { say: "My uncle died of liver disease. He drank, but I don’t much.", after: "z3:fib4" }),
      q("z3:fib4", "key", "Calculate her FIB-4 score from today’s results", "This is the key check. FIB-4 estimates the risk of liver scarring: below 1.3 low, 1.3 to 3.25 indeterminate, above 3.25 high. An indeterminate score needs a second test.", { result: "Age 46, AST 58, ALT 84, platelets 182. FIB-4 = (46 × 58) ÷ (182 × √84) = 1.60." }),
      q("z3:alcohol", "useful", "Ask about alcohol using AUDIT-C", "Useful. Alcohol is a common cause of raised liver tests; her intake is within low-risk limits.", { say: "About ten units a week, mostly wine at the weekend. I’ve cut down since the diabetes." }),
      q("z3:otc", "useful", "Ask about anything she buys herself", "Useful. Herbal supplements, turmeric included, can injure the liver. Stopping it is part of the plan.", { say: "Still the turmeric capsules for my knees. Are they a problem?" }),
      q("z3:screen", "useful", "Request a liver screen and an ultrasound", "Useful. Other causes must be ruled out before calling it fatty liver disease.", { result: "Requested: hepatitis B and C, ferritin and transferrin saturation, liver autoantibodies and immunoglobulins, and a liver ultrasound." }),
      q("z3:stop", "distractor", "Stop all her medicines until the liver settles", "Not needed. Her ALT was raised before treatment and has not doubled since the statin, and stopping everything loses her diabetes, blood pressure and heart protection.", { result: "Not done." }),
    ]),
    decision: { prompt: "What is your plan?", options: [
      { id: "a", text: "Stop metformin and atorvastatin: they caused it", quality: "unsafe", feedback: "Her ALT was already raised before treatment. NICE: keep statins in MASLD unless liver enzymes double within three months of starting; hers went from 46 to 84, less than double. Stopping loses her diabetes and heart protection.", source: cite("ng49", "1.7.2") },
      { id: "b", text: "Indeterminate FIB-4: liver screen, stop turmeric, request an ELF test", quality: "best", feedback: "A FIB-4 of 1.60 sits between 1.3 and 3.25, so advanced fibrosis is neither ruled in nor out. An ELF test (NICE NG49) then decides who needs a liver specialist. Rule out other causes and stop the supplement meanwhile.", source: LIVER },
      { id: "c", text: "FIB-4 is low: reassure and repeat in three years", quality: "unsafe", feedback: "1.60 is above the low-risk cut-off of 1.3. Treating it as low risk could miss advanced fibrosis.", source: LIVER },
      { id: "d", text: "Refer to the liver clinic straight away", quality: "acceptable", feedback: "Not wrong, but an ELF test first spares most people with an indeterminate FIB-4 an unnecessary referral.", source: LIVER },
    ] },
    explain: "Your liver test is mildly raised. With diabetes and extra weight, the most common reason is fat building up in the liver. None of your prescribed tablets need stopping, but please stop the turmeric, as some supplements can affect the liver. A score from your blood tests is in the middle range, so one more blood test, called ELF, will tell us whether the liver is scarred. Losing some weight and keeping your sugar down both help the liver.",
    needsPrescription: false,
    resources: [
      { title: "FIB-4 calculator", source: "Built into Flexylen", when: "A raised ALT or suspected fatty liver: score the risk of scarring from age, AST, ALT and platelets. Below 1.3 low; 1.3 to 3.25 indeterminate; above 3.25 high. Thresholds from the BSG 2018 guideline and local pathways, not NICE." },
      { title: NG49.title, source: NG49.source, url: NG49.url, when: "Suspected MASLD: test for advanced fibrosis with ELF (10.51 or above means refer); keep statins unless liver enzymes double within three months of starting. Renamed and updated July 2026." },
      { title: BSG_LFT.title, source: BSG_LFT.source, url: BSG_LFT.url, when: "Any abnormal liver blood test: the standard liver screen, and when to refer." },
      { title: "Atorvastatin", source: "BNF", url: "https://bnf.nice.org.uk/drugs/atorvastatin/", when: "Before changing a statin: dose, liver monitoring and interactions." },
    ],
  },
};

/** Why each patient has come, in their words. Asked with the same opening question in every visit. */
const reasons: Record<string, [string, string]> = {
  "foundation": ["f", "To find out whether I really need tablets. I’d rather avoid them if I can."],
  "intermediate": ["i", "To show you my home readings. I think they tell a different story from the ones here."],
  "advanced": ["a", "To find out why getting up has become so hard. I don’t want to end up falling."],
  "first-prescription": ["p", "To hear what my options are, and to choose something I can live with."],
  "young-adult": ["y", "To find out why I’ve got this at 32, and whether I really need tablets."],
  "step-two": ["s", "To find out what happens next. I take it every day and the numbers are still up."],
  "ace-renal": ["r", "To find out whether I should stop the new tablet. The kidney result has worried me."],
  "severe-bp": ["v", "The nurse sent me through. I’d like to know how serious it is, because I feel fine."],
  "pregnancy-planning": ["g", "To check my tablet is safe before we start trying for a baby."],
  "frailty": ["t", "To find out whether my tablets are behind the falls. My daughter thinks they are."],
  "resistant-ckd": ["k", "To find out why it’s still so high when I take everything, and what else can be done."],
  "amlodipine-oedema": ["o", "To get my ankles sorted. I’d like a tablet that doesn’t do this."],
  "albuminuric-ckd": ["b", "To find out what the protein means, and whether my treatment needs to change."],
  "supply-shortage": ["u", "To sort out my prescription before I run out. I’ve only three tablets left."],
  "pregnancy-26": ["e", "I’m frightened something is wrong with me or the baby. I need to know what to do."],
  "carehome-dysphagia": ["h", "To find a way to take my tablets that doesn’t make me choke. And I want a say in it."],
  "context-black-48": ["c", "To understand what the high reading means for me, and what happens next."],
  "context-south-asian-48": ["n", "To find out which tablet would suit me, and why."],
  "context-black-diabetes": ["d", "To find out what the blood pressure means on top of my diabetes."],
  "context-age-58": ["w", "To find out whether I need a tablet, and whether my age changes which one."],
  "context-diabetes-liver": ["z", "To find out whether the sugar and the blood pressure are linked, and what I need to do."],
  "context-albuminuria": ["l", "To find out whether the protein and my blood pressure are linked."],
};
/** What the learner should leave knowing, for each visit: [index of the source in learnMore, title, points, local-practice questions]. */
const takeAwayFor: Record<string, (v: ClinicVisit) => TakeAway> = {
  "intermediate": (v) => ({ title: "High in clinic, fine at home: what to do", points: ["Clinic reading above target: check home or ambulatory readings before changing treatment.", "Home readings: twice a day for at least four days, ideally seven. Discard day one and average the rest.", "The home target is 5 mmHg lower: below 135/85 under 80, below 145/85 at 80 or over.", "Check the monitor is validated and the cuff fits before trusting the numbers."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Does your practice keep a list of validated home monitors to recommend?" }, { id: "b", ask: "How do patients send in home readings, and who reviews them?" }, { id: "c", ask: "Who do you ask when clinic and home readings disagree by a lot?" }] }),
  "advanced": (v) => ({ title: "Dizzy on standing: what to do", points: ["Measure blood pressure lying or seated, then again after standing for at least one minute.", "A fall in systolic pressure of 20 mmHg or more, or diastolic of 10 or more, is postural hypotension, with or without symptoms.", "Review the medicines, and use the standing reading to guide treatment from then on.", "At 80 or over the clinic target is below 150/90; use clinical judgement in frailty."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Is standing blood pressure part of your practice's review template for older patients?" }, { id: "b", ask: "How does your practice refer to the falls service?" }, { id: "c", ask: "Who do you ask about which medicine to reduce first?" }] }),
  "first-prescription": (v) => ({ title: "Starting the first medicine: what to do", points: ["Stage 2 on home or ambulatory readings: offer a medicine as well as lifestyle advice, at any age.", "Step 1 under 55, or with type 2 diabetes at any age: an ACE inhibitor or ARB.", "Step 1 at 55 or over, or with Black African or African-Caribbean family origin and no diabetes: a calcium channel blocker.", "Agree the choice with the patient, then review blood pressure and side effects after starting."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Which first-line medicines does your local formulary list?" }, { id: "b", ask: "Who books the review after a new prescription, and when?" }, { id: "c", ask: "Who do you ask if the patient declines treatment?" }] }),
  "young-adult": (v) => ({ title: "High blood pressure under 40: what to do", points: ["Under 40 with hypertension: consider specialist assessment for a secondary cause and for long-term risk.", "Ten-year risk scores can underestimate lifetime risk in younger adults.", "A low potassium before any treatment raises the question of an aldosterone problem.", "Look for clues: sudden onset, kidney disease, and medicines or drugs that raise blood pressure."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Where does your practice refer suspected secondary hypertension?" }, { id: "b", ask: "Which tests does the local clinic want done before referral?" }, { id: "c", ask: "Who do you ask about starting treatment while he waits?" }] }),
  "step-two": (v) => ({ title: "Above target on one medicine: what to do", points: ["Check adherence and home readings before adding anything.", "Make sure the current medicine is at the best dose he tolerates.", "Step 2 after an ACE inhibitor or ARB: add a calcium channel blocker or a thiazide-like diuretic.", "Targets under 80: clinic below 140/90, home average below 135/85."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Can you change doses under your own prescribing scope, or does the GP sign off?" }, { id: "b", ask: "How soon after a change does your practice recheck bloods and blood pressure?" }, { id: "c", ask: "Who do you ask when a patient is reluctant to add a second medicine?" }] }),
  "ace-renal": (v) => ({ title: "Kidney result worse on an ACE inhibitor: what to do", points: ["Compare with baseline: a creatinine rise of 30% or more, or an eGFR fall of 25% or more, needs action.", "Look for causes: dehydration, vomiting and anti-inflammatory painkillers.", "With fluid loss, pause the ACE inhibitor until he eats and drinks normally. Avoid anti-inflammatory painkillers with it; offer another painkiller.", "Potassium of 6.0 or more: stop the ACE inhibitor and get same-day advice."], source: v.learnMore[1]!, practice: [{ id: "a", ask: "What is your practice's sick-day guidance, and is there a leaflet to give?" }, { id: "b", ask: "How do urgent blood results reach a prescriber the same day?" }, { id: "c", ask: "Who do you ask about same-day assessment for acute kidney injury?" }] }),
  "severe-bp": (v) => ({ title: "180/120 or more: what to do", points: ["Look for red flags: confusion, chest pain, signs of heart failure, acute kidney injury, retinal haemorrhage or papilloedema.", "Red flags, or suspected phaeochromocytoma: refer for specialist assessment the same day.", "No red flags: check for target-organ damage as soon as possible.", "Damage found: consider treatment now. None found: repeat the clinic reading, or arrange ambulatory or home monitoring, with review within seven days."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Can your practice do a same-day ECG, urine test and bloods?" }, { id: "b", ask: "Who examines the fundi in your practice?" }, { id: "c", ask: "Who do you ask, and which number do you ring, for same-day specialist advice?" }] }),
  "pregnancy-planning": (v) => ({ title: "Planning a pregnancy on blood pressure medicine: what to do", points: ["ACE inhibitors and ARBs raise the risk of birth defects: discuss alternatives before she conceives.", "Thiazide and thiazide-like diuretics may also carry a risk; discuss alternatives.", "Choose the alternative with her other conditions in mind: asthma makes a beta blocker unsuitable.", "If she becomes pregnant on an ACE inhibitor: stop it and offer an alternative, ideally within two working days."], source: v.learnMore[1]!, practice: [{ id: "a", ask: "Who offers pre-pregnancy advice for women on long-term medicines in your area?" }, { id: "b", ask: "Does your system flag women of childbearing age on ACE inhibitors or ARBs?" }, { id: "c", ask: "Who do you ask about switching before conception?" }] }),
  "frailty": (v) => ({ title: "Falls and frailty: what to do", points: ["Measure standing blood pressure in anyone with falls or dizziness.", "At 80 or over the clinic target is below 150/90.", "In frailty or multimorbidity, use clinical judgement: fewer medicines may be the right plan.", "Reduce one medicine at a time, then recheck standing blood pressure and bloods."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "How does your practice record frailty, and who reviews it?" }, { id: "b", ask: "How are carers told about a change to the medicines box?" }, { id: "c", ask: "Who do you ask before stopping a medicine: the GP or the frailty team?" }] }),
  "resistant-ckd": (v) => ({ title: "True resistant hypertension: what to do", points: ["Confirm it first: adherence checked, postural hypotension excluded, out-of-office readings still high on three medicines at best tolerated doses.", "Potassium 4.5 or less: consider low-dose spironolactone, with caution if eGFR is reduced.", "Potassium above 4.5: consider an alpha blocker or beta blocker instead.", "Still uncontrolled on four medicines at best doses: seek specialist advice."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Who checks potassium after a change, and how quickly?" }, { id: "b", ask: "Where is your local hypertension or kidney clinic, and how do you refer?" }, { id: "c", ask: "Who do you ask before adding a fourth medicine in CKD?" }] }),
  "amlodipine-oedema": (v) => ({ title: "Ankle swelling on amlodipine: what to do", points: ["Exclude other causes first: heart failure, a clot in one leg, kidney disease.", "Ask about missed doses: side effects are a common reason readings stay high.", "NICE: if a calcium channel blocker is not tolerated because of oedema, offer a thiazide-like diuretic.", "Do not add a loop diuretic for the swelling; change what is causing it."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Which alternatives does your formulary list, and is lercanidipine one of them?" }, { id: "b", ask: "Who reviews the patient about four weeks after a switch?" }, { id: "c", ask: "Who do you ask if the swelling is in one leg only?" }] }),
  "albuminuric-ckd": (v) => ({ title: "Protein in the urine: what to do", points: ["CKD: offer an ACE inhibitor or ARB at ACR 3 or more with diabetes, over 30 with hypertension, or 70 or more.", "ACR of 70 or more: aim for a clinic blood pressure below 130/80.", "U&Es before starting and 1–2 weeks after each change. Potassium above 5.0: do not start; 6.0 or more: stop.", "Type 2 diabetes: offer an SGLT2 inhibitor too, once the ACE inhibitor or ARB dose is optimised (NICE NG28, 2026)."], source: v.learnMore[1]!, practice: [{ id: "a", ask: "Who repeats the urine ACR, and how is the result flagged?" }, { id: "b", ask: "Does your practice start SGLT2 inhibitors, or refer?" }, { id: "c", ask: "Who do you ask about referral to the kidney clinic?" }] }),
  "supply-shortage": (v) => ({ title: "Medicine out of stock: what to do", points: ["Check how many doses are left, so you know how urgent it is.", "Check an official source for the shortage: which product, how long, and what is advised.", "Modified-release and standard tablets are not the same dose for dose; check before switching.", "Any substitute needs the same checks as a new medicine, and a plan to review."], source: v.learnMore[1]!, practice: [{ id: "a", ask: "Who in your team has access to the Medicines Supply Tool?" }, { id: "b", ask: "How does your local pharmacy tell the practice about a shortage?" }, { id: "c", ask: "Who do you ask before switching a patient to a different medicine?" }] }),
  "pregnancy-26": (v) => ({ title: "Pregnant with high blood pressure and symptoms: what to do", points: ["160/110 or more in pregnancy is severe hypertension: hospital assessment the same day.", "Headache, visual disturbance, pain under the ribs, vomiting or sudden swelling suggest pre-eclampsia.", "Test the urine for protein, but do not wait for results before you refer.", "Reduced baby movements need assessment the same day."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "What is the number for your maternity assessment unit?" }, { id: "b", ask: "Who arranges transport if she cannot get there safely?" }, { id: "c", ask: "Who do you ask in the practice before she leaves the building?" }] }),
  "carehome-dysphagia": (v) => ({ title: "Cannot swallow tablets: what to do", points: ["Ask for a swallowing assessment before changing how medicines are given.", "Never crush modified-release tablets: the whole dose is released at once.", "Crushing or opening is usually outside the licence; look for a licensed liquid or check a specialist source first.", "Covert administration needs a capacity assessment and a best-interests decision. She has asked to be consulted."], source: v.learnMore[1]!, practice: [{ id: "a", ask: "How are changes written on the care home's medicines chart?" }, { id: "b", ask: "Who refers to speech and language therapy?" }, { id: "c", ask: "Who do you ask whether a tablet can be crushed?" }] }),
  "context-black-48": (v) => ({ title: "Step one and family origin: what to do", points: ["Ask how the patient describes their family origin. Never infer it from appearance.", "Black African or African-Caribbean family origin, no type 2 diabetes: a calcium channel blocker at step 1, at any age.", "If an ACE inhibitor or ARB is needed later, an ARB is preferred.", "Explain why you ask: it changes which medicine is likely to work best."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "How is family origin recorded in your practice system, and who asks?" }, { id: "b", ask: "Which calcium channel blocker is first on your formulary?" }, { id: "c", ask: "Who do you ask if a patient objects to the question?" }] }),
  "context-south-asian-48": (v) => ({ title: "Step one under 55: what to do", points: ["Under 55 and not of Black African or African-Caribbean family origin: an ACE inhibitor or ARB at step 1.", "South Asian family origin does not change step 1 in NICE NG136.", "It does raise cardiovascular and diabetes risk: check HbA1c and estimate his risk.", "Check U&Es before an ACE inhibitor or ARB, and one to two weeks after starting."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Which risk calculator does your practice use, and does it record ethnicity?" }, { id: "b", ask: "How are the blood tests after starting booked?" }, { id: "c", ask: "Who do you ask if the first blood test after starting is abnormal?" }] }),
  "context-black-diabetes": (v) => ({ title: "Step one with type 2 diabetes: what to do", points: ["Type 2 diabetes: an ACE inhibitor or ARB at step 1, at any age and any family origin.", "Black African or African-Caribbean family origin: choose an ARB in preference to an ACE inhibitor.", "Check U&Es before starting, and one to two weeks after.", "Diabetes review: yearly ACR and eye screening, and an SGLT2 inhibitor offered alongside metformin (NICE NG28, 2026)."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Who runs diabetes reviews in your practice, and do they include blood pressure?" }, { id: "b", ask: "How are the blood tests after starting booked?" }, { id: "c", ask: "Who do you ask if potassium is raised before you start?" }] }),
  "context-age-58": (v) => ({ title: "Step one at 55 or over: what to do", points: ["55 or over with no type 2 diabetes: a calcium channel blocker at step 1, whatever the family origin.", "Under 80, the clinic target is below 140/90.", "Warn about ankle swelling, flushing and headache, and ask her to report them.", "If a calcium channel blocker is not tolerated, offer a thiazide-like diuretic."], source: v.learnMore[0]!, practice: [{ id: "a", ask: "Which calcium channel blocker is first on your formulary?" }, { id: "b", ask: "Who books the review after a first prescription, and when?" }, { id: "c", ask: "Who do you ask if she wants to try lifestyle changes alone?" }] }),
  "context-albuminuria": (v) => ({ title: "Albuminuria changes the rule: what to do", points: ["Heavy albuminuria with CKD or diabetes comes before the age and family-origin rule: offer an ACE inhibitor or ARB.", "ACR of 70 or more: aim for a clinic blood pressure below 130/80.", "Increase to the highest dose she tolerates, checking U&Es one to two weeks after each change.", "Black African or African-Caribbean origin: consider an ARB first. Type 2 diabetes: offer an SGLT2 inhibitor once the ARB dose is optimised."], source: v.learnMore[1]!, practice: [{ id: "a", ask: "Who repeats the urine ACR, and how is the result flagged?" }, { id: "b", ask: "Does your practice start SGLT2 inhibitors, or refer?" }, { id: "c", ask: "Who do you ask about referral to the kidney clinic?" }] }),
};
export const clinicVisits: Record<string, ClinicVisit> = Object.fromEntries(Object.entries(visitsBase).map(([id, v]) => {
  const r = reasons[id];
  if (!r) return [id, v];
  const opening = q(`${r[0]}:reason`, "useful", REASON_LABEL, REASON_WHY, { say: r[1], ref: REASON_REFS });
  const review = reviewFor[id], later = laterFor[id];
  const tag = (x: ReviewVisitData | undefined, scope: string) => (x ? { ...x, stage: { ...x.stage, bank: x.stage.bank.map(withConcernRefs).map(withSources(id, scope)) }, decision: { ...x.decision, options: x.decision.options.map((o) => { const c = decisionSources[`${scope}|${id}|${o.id}`]; return c ? { ...o, source: citeLine(c) } : o; }) } } : undefined);
  return [id, { ...v, stages: v.stages.map((st, n) => ({ ...st, bank: (n === 0 ? [opening, ...st.bank] : st.bank).map(withConcernRefs).map(withSources(id, "stage")) })), rubric: { ...v.rubric, reason: opening.id }, takeAway: v.takeAway ?? takeAwayFor[id]?.(v), review: tag(review, "review"), later: tag(later, "later") }];
}));

