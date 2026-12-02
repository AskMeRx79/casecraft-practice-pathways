// Clinic-visit content for the hypertension cases beyond case 4 (DRAFT — pending clinical review).
// Each visit follows the case 4 pattern: a record, a staged question bank with the patient's replies, one
// closing assessment, tap-based plan and safety-net choices, and the consultation score configuration.
// Everything here is fictional and written for training. Patient replies have no voice clips yet.
import type { Decision } from "./data";
import type { AssessmentPilot, CloseOption, CoachItem, CoachKind, CoachStage, ConsultationCue, PatientRecord, VisitObservations } from "./assessment-pilot";

export interface ClinicVisit {
  pilot: AssessmentPilot;
  stages: CoachStage[];
  record: PatientRecord;
  observations: VisitObservations;
  cues: ConsultationCue[];
  plan: CloseOption[];
  safetyNet: CloseOption[];
  rubric: { concerns: { full: string[]; partial: string[] }; serious: { full: string[]; partial: string[] }; history: string[] };
  learnMore: { title: string; source: string; url: string }[];
}

type Extra = { action?: string; say?: string; result?: string; after?: string };
const q = (id: string, kind: CoachKind, label: string, response: string, x: Extra = {}): CoachItem => ({ id, kind, label, response, ...(x.action ? { actionId: x.action } : {}), ...(x.say ? { say: x.say } : {}), ...(x.result ? { result: x.result } : {}), ...(x.after ? { after: x.after } : {}) });
const opt = (id: string, text: string, quality: "best" | "acceptable" | "unsafe", feedback: string, source: string, consequence: string) => ({ id, text, quality, feedback, source, consequence });
const plan = (id: string, text: string, quality: CloseOption["quality"], why: string, monitoring = false): CloseOption => ({ id, text, quality, why, ...(monitoring ? { monitoring: true } : {}) });
const NG136 = { title: "Hypertension in adults: diagnosis and management (NG136)", source: "NICE", url: "https://www.nice.org.uk/guidance/ng136" };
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
      { id: "confirm", why: "Technique and cuff were right and the readings repeat at 154/96 and 152/94. Clinic readings still need ambulatory monitoring to confirm the diagnosis." },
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
      q("f:confirm", "key", "Check the cuff and technique, then arrange ambulatory monitoring", "This is the key step. A clinic reading of 140/90 or more needs ambulatory or home readings to confirm hypertension before treatment.", { action: "confirm", result: "Cuff size and technique are correct. Repeat readings 154/96 and 152/94 mmHg. Ambulatory monitoring is booked." }),
      q("f:legs", "distractor", "Measure blood pressure in her legs", "Not indicated here.", { result: "No leg cuff is available in the room today." }),
      q("f:arms", "useful", "Measure blood pressure in both arms", "Useful. Both arms are measured at first assessment; a difference of more than 15 mmHg would matter.", { result: "Right arm 154/96, left arm 152/94 mmHg." }),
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
    bp: { systolic: 154, diastolic: 96, heartRate: 74, recorded: "Reading taken by the healthcare assistant today: 154/96 mmHg, seated.", arm: "Her upper arm measures 29 cm round.", positions: positions("her"), cuffs: cuffs("standard") },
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
      q("i:adherence", "key", "Do you take the ramipril every day? Anything you buy yourself?", "This is the key question. He takes it reliably and nothing interferes, so the home readings show his treated blood pressure.", { action: "meds", say: "Every morning without fail. I don’t take anything else." }),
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
    letters: [],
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
    letters: [],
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
  learnMore: [NG136],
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
      opt("a", "Stage 2 hypertension: offer treatment now", "best", "A daytime ambulatory average of 150/95 or more is stage 2, and drug treatment is offered whatever the cardiovascular risk. She has no red-flag symptoms and normal baseline tests, so this is a planned shared decision.", DX, "You offer treatment alongside lifestyle advice."),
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
      q("p:abpm", "key", "Review her ambulatory monitoring result", "This is the key check. A daytime average of 150/95 or more is stage 2.", { action: "home", result: "Daytime ambulatory average 156/96 mmHg." }),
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
      opt("c", "Stage 1 hypertension: repeat the bloods first", "acceptable", "Repeating the potassium is sensible, but his age alone already warrants specialist assessment. Do both; do not wait for one before the other.", "NICE NG136 · specialist investigations", "The referral is delayed."),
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
      q("y:abpm", "key", "Review his ambulatory monitoring result", "This is the key check. A daytime average of 135/85 or more confirms hypertension.", { action: "home", result: "Daytime ambulatory average 148/94 mmHg." }),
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
    letters: [],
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

export const clinicVisits: Record<string, ClinicVisit> = { foundation, intermediate, advanced, "first-prescription": firstPrescription, "young-adult": youngAdult, "step-two": stepTwo };
