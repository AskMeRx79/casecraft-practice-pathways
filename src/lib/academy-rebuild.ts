// Rebuilt content for hypertension cases 5–22 (released by the clinical lead 2026-11-29).
// Each case gets: an accurate patient summary and sex, findings that match the request, the patient's own
// words for key questions, and three decisions (interpret → plan → follow-up) with feedback that explains
// why and names its source. Summarised in our own words from NICE NG136, NG203, NG133, NG148, the BNF and SPS.
// Figures invented for the fictional patients (e.g. lifestyle details) are consistent with the original data.
import type { ReleaseSwitch } from "./topics";

/**
 * RELEASE SWITCH for the rebuilt cases 5–22. While `{ status: "draft" }` only the educator view shows the
 * rebuilt version (with the draft badge) and learners keep the earlier cases. After clinical review, set
 * `{ status: "approved", on: "YYYY-MM-DD" }`.
 */
export const HTN_REBUILD_RELEASE = { status: "approved", on: "2026-11-29" } as ReleaseSwitch;

/** [text, quality, feedback (why), source] */
export type RO = [string, "best" | "acceptable" | "unsafe", string, string];
export interface Rebuild {
  sex: "Female" | "Male";
  summary: string;
  /** Finding text per action id (replaces the generated text). */
  find: Record<string, string>;
  /** [learner question, patient answer] per action id. */
  say: Record<string, [string, string]>;
  first: { prompt: string; requires: string[]; options: RO[] };
  /** Feedback for the plan's best option, when the scenario has none. */
  why?: string;
  /** Replaces the generic third plan option. */
  third?: RO;
  last: { prompt: string; options: RO[] };
}

const NG136 = "NICE NG136";
const stage2Find = (sex: "Female" | "Male", diabetes: boolean) => ({
  symptoms: "No headaches, chest pain, breathlessness or visual symptoms. Feels well.",
  examination: "Pulse regular. Standing BP 160/98 at 1 minute; no postural drop. Fundoscopy normal.",
  home: "Daytime ABPM average 156/96: stage 2.",
  bloods: `eGFR 82, potassium 4.2, sodium 140, urine ACR 1.2 mg/mmol, HbA1c ${diabetes ? "52 on metformin" : "38"}. ECG normal.`,
  history: diabetes ? "Type 2 diabetes for three years, on metformin. No kidney disease, cardiovascular disease or heart failure." : "No type 2 diabetes, kidney disease, cardiovascular disease or heart failure.",
  adherence: `${diabetes ? "Takes metformin every day." : "Takes no regular medicines."} Would like to understand why one tablet is chosen over another.`,
  ...(sex === "Female" ? {} : {}),
});
const originQ = "Some blood pressure medicines are recommended partly by family background. How would you describe yours?";
const originNote = (o: string) => `Self-reported family origin: ${o}. Record it in the person's own words; never infer it from appearance.`;

export const rebuilds: Record<string, Rebuild> = {
  "first-prescription": {
    sex: "Female", summary: "New stage 2 hypertension confirmed on ABPM; no other known conditions.",
    find: {
      symptoms: "No headache, visual change, chest pain or breathlessness. Worried about side effects and taking tablets for life.",
      examination: "Pulse regular. Standing BP 158/98 at 1 minute; no postural drop. Fundoscopy normal.",
      home: "Daytime ABPM average 156/96: stage 2.",
      bloods: "QRISK3 16%. eGFR 82, creatinine 80 µmol/L, potassium 4.2, sodium 140, urine ACR 1.2 mg/mmol, HbA1c 38. ECG normal.",
      history: "No diabetes, kidney disease or cardiovascular disease. No target organ damage.",
      adherence: "Takes no regular medicines. Prefers one tablet a day and wants to understand the options.",
      lifestyle: "Adds salt at the table; walks at weekends; about 10 units of alcohol a week; non-smoker.",
      "family-origin": originNote("mixed Black African and White British"),
    },
    say: {
      symptoms: ["Any headaches, chest pain or problems with your sight?", "No, nothing like that. I feel well. I'm just worried about side effects, and being on tablets for life."],
      adherence: ["How do you feel about starting a medicine?", "I'd take one if I understand why. One tablet a day would suit me best."],
      "family-origin": [originQ, "Mixed. My mum's Nigerian and my dad's White British."],
    },
    first: { prompt: "ABPM is 156/96. How do you classify this, and what follows?", requires: ["home", "bloods"], options: [
      ["Stage 2 hypertension: offer drug treatment alongside lifestyle advice, whatever her QRISK3", "best", "Stage 2 is clinic BP 160/100 or more with an ABPM or HBPM average of 150/95 or more. NICE offers drug treatment to adults of any age with persistent stage 2, in addition to lifestyle advice.", `${NG136} · diagnosing hypertension and starting treatment`],
      ["Stage 1: lifestyle advice only for now", "unsafe", "ABPM 156/96 is above the stage 2 threshold of 150/95. Lifestyle advice alone leaves confirmed stage 2 untreated.", `${NG136} · diagnosing hypertension`],
      ["Stage 2, but repeat the ABPM before discussing treatment", "acceptable", "The ABPM is valid and already confirms the diagnosis. Repeating it delays a treatment offer without adding information.", `${NG136} · diagnosing hypertension`],
    ] },
    third: ["Offer an ACE inhibitor as step 1", "acceptable", "At 55 or over without type 2 diabetes NICE offers a CCB first. If a CCB is not tolerated, NICE offers a thiazide-like diuretic, so explain and record why you are departing from the first offer.", `${NG136} · step 1 treatment`],
    last: { prompt: "What follow-up do you arrange after starting treatment?", options: [
      ["Review BP and side effects in about 4 weeks, aiming for clinic BP below 140/90 (home average below 135/85), then annually once controlled", "best", "Under 80, the clinic target is below 140/90, or below 135/85 on home or ambulatory readings. Review until BP is controlled, then at least once a year.", `${NG136} · monitoring treatment and targets`],
      ["No follow-up unless she feels unwell", "unsafe", "Hypertension rarely causes symptoms, so waiting for them means uncontrolled BP and side effects go unnoticed.", `${NG136} · monitoring treatment`],
      ["Review in six months", "acceptable", "Too long after a new medicine: dose changes and side effects are best picked up within weeks.", `${NG136} · monitoring treatment`],
    ] },
  },
  "young-adult": {
    sex: "Male", summary: "Stage 1 hypertension confirmed on ABPM at age 32; low potassium on baseline bloods.",
    find: {
      symptoms: "No headaches, palpitations, sweating or muscle weakness. No snoring or daytime sleepiness. Anxious about the diagnosis at his age.",
      examination: "Pulse 72 regular. BMI 24. No radio-femoral delay or renal bruit. Standing BP unchanged.",
      home: "Daytime ABPM average 148/94: stage 1.",
      bloods: "Potassium 3.2 mmol/L (low) before any treatment; sodium 139; eGFR 94; urine ACR normal.",
      history: "No kidney disease or diabetes. Father developed hypertension in his 40s. No liquorice, decongestants, steroids or recreational drugs.",
      adherence: "Takes no medicines. Wants to know why this has happened at his age.",
      lifestyle: "Gym three times a week; low alcohol; non-smoker; little added salt.",
    },
    say: {
      symptoms: ["Any headaches, palpitations, sweats or muscle weakness?", "No, none of those. I feel fine, which is why this has thrown me."],
      adherence: ["What worries you most about this?", "Mainly why it's happened at my age. Nobody I know my age is on tablets."],
    },
    first: { prompt: "What do you make of a potassium of 3.2 before any treatment?", requires: ["bloods", "history"], options: [
      ["It raises suspicion of a secondary cause such as primary aldosteronism, alongside his age", "best", "Unprovoked low potassium with hypertension suggests primary aldosteronism. An aldosterone-to-renin ratio is the usual first test, ideally before drugs that interfere with it; follow local specialist advice.", `${NG136} · specialist investigation; NICE CKS hypertension (secondary causes)`],
      ["It is incidental: ignore it", "unsafe", "Low potassium in an untreated young adult with hypertension is a recognised pointer to a treatable cause. Ignoring it risks years on the wrong treatment.", "NICE CKS hypertension (secondary causes)"],
      ["Repeat the U&Es first to confirm", "acceptable", "Reasonable to confirm, but do not let it delay referral: his age alone already merits considering specialist evaluation.", `${NG136} · specialist investigation`],
    ] },
    why: "NICE advises considering specialist evaluation of secondary causes in adults under 40 with hypertension, and 10-year risk tools underestimate lifetime risk at this age. Unprovoked low potassium strengthens the case for referral.",
    third: ["Refer, and give lifestyle advice while he waits", "acceptable", "Referral is right. Also explain that treatment is not ruled out: agree with the specialist whether to start a drug meanwhile, and which, since some affect the tests.", `${NG136} · adults under 40`],
    last: { prompt: "What do you tell him while he waits for the specialist?", options: [
      ["Explain why his age and potassium matter, give lifestyle advice, agree an interim BP plan with the specialist, and say when to seek help urgently", "best", "He leaves understanding the reason for referral, with a plan for his BP in the meantime and clear safety-net advice.", `${NG136} · adults under 40; shared decision-making`],
      ["Reassure him that nothing needs doing until the clinic", "unsafe", "His BP is confirmed as raised and a cause may be found. Without a plan or safety-net he may not attend or act on symptoms.", `${NG136} · adults under 40`],
      ["Lifestyle advice only", "acceptable", "Helpful, but he also needs to know why he is being referred and what to do if he becomes unwell.", `${NG136} · lifestyle interventions`],
    ] },
  },
  "step-two": {
    sex: "Male", summary: "Hypertension on ramipril 5 mg for six months; home readings remain above target.",
    find: {
      symptoms: "No cough, dizziness on standing or ankle swelling. Feels well.",
      examination: "Pulse 68 regular. Standing BP 150/92 at 1 minute; no postural drop.",
      home: "Structured HBPM over 7 days, day 1 discarded: average 146/90 (target below 135/85).",
      bloods: "eGFR 76, potassium 4.4, sodium 139; stable since starting ramipril.",
      history: "No diabetes, kidney disease or cardiovascular disease.",
      adherence: "Takes ramipril every morning; pharmacy collections match. Open to a second tablet if it is needed.",
      lifestyle: "Has cut down salt; walks daily; about 12 units of alcohol a week.",
    },
    say: {
      symptoms: ["Any cough, dizziness or swollen ankles?", "No, none of that. I feel fine on it."],
      adherence: ["How do you get on with taking the ramipril?", "Every morning with my tea, I don't miss it. If I need a second tablet, so be it."],
    },
    first: { prompt: "Home average is 146/90 on ramipril 5 mg. Is his BP controlled?", requires: ["home", "adherence"], options: [
      ["No: under 80 the home target is below 135/85, so he is above target despite good adherence", "best", "For adults under 80, NICE targets clinic BP below 140/90 and home or ambulatory averages below 135/85. His structured home readings are above that.", `${NG136} · targets`],
      ["Yes: it is under 150/90", "unsafe", "150/90 is the clinic target for people aged 80 and over. At 64 his home target is below 135/85.", `${NG136} · targets`],
      ["Unsure: arrange ABPM first", "acceptable", "His home monitoring was done properly and is enough. Another test delays the next step.", `${NG136} · monitoring treatment`],
    ] },
    third: ["Increase ramipril to 10 mg and review", "acceptable", "Optimising the dose is reasonable before adding a drug. Agree it with him, recheck U&Es 1–2 weeks after the change, and add a second drug if BP stays above target.", `${NG136} · step 2; BNF ramipril`],
    last: { prompt: "After adding a second medicine, what do you arrange?", options: [
      ["Review BP and side effects in about 4 weeks; warn about ankle swelling with a CCB, or check U&Es after starting a thiazide-like diuretic", "best", "Each class has its own check: ankle swelling, flushing and headache with a CCB; sodium, potassium and kidney function with a thiazide-like diuretic.", `${NG136} · step 2; BNF amlodipine and indapamide`],
      ["No review: add it to the repeat prescription", "unsafe", "Without a review you cannot tell whether the new drug works or is tolerated, and electrolyte changes on a diuretic go unseen.", `${NG136} · monitoring treatment`],
      ["Review BP in 4 weeks without discussing side effects", "acceptable", "The timing is right, but people who are not warned about side effects often stop the tablet without telling anyone.", `${NG136} · supporting adherence`],
    ] },
  },
  "ace-renal": {
    sex: "Male", summary: "Started ramipril two weeks ago; takes ibuprofen for knee pain; unwell with vomiting for two days.",
    find: {
      symptoms: "Vomiting and poor intake for two days; passing less urine; light-headed on standing. No chest pain or breathlessness.",
      examination: "Dry mouth. Pulse 96. BP 118/70 lying, 102/62 standing.",
      home: "Clinic BP 142/86 last week, before the vomiting started.",
      bloods: "Creatinine 100 → 138 µmol/L (+38%) since starting ramipril; eGFR 60 → 41; potassium 5.4; sodium 137.",
      history: "Osteoarthritis of the knees. No known kidney disease or diabetes.",
      adherence: "Has taken ramipril every morning, including while vomiting. Buys ibuprofen and takes it three times a day.",
      lifestyle: "Drinking very little while unwell.",
    },
    say: {
      symptoms: ["How have you been over the last few days?", "Rough. I've been sick for two days and can hardly keep anything down. I get light-headed when I stand."],
      adherence: ["Have you kept taking your tablets while you've been ill?", "Yes, the ramipril every morning. And ibuprofen three times a day for my knees."],
    },
    first: { prompt: "How do you interpret the blood results?", requires: ["bloods", "symptoms", "meds"], options: [
      ["A creatinine rise of 30% or more from dehydration plus an ACE inhibitor and an NSAID, with raised potassium", "best", "A rise of 30% or more after starting an ACE inhibitor needs action. Vomiting and an NSAID explain it and put him at risk of acute kidney injury. Potassium 5.4 adds urgency.", "NICE NG148 · acute kidney injury; NICE NG203"],
      ["An expected small rise after starting an ACE inhibitor", "unsafe", "A rise under 30% can be accepted with monitoring. 38% with acute illness and an NSAID is not expected and needs action today.", "NICE NG203 · ACE inhibitor monitoring"],
      ["Kidney function worse, cause unclear: repeat U&Es tomorrow before changing anything", "acceptable", "Repeating promptly is right, but the reversible causes are already clear. Act on the NSAID, fluids and ACE inhibitor today.", "NICE NG148 · acute kidney injury"],
    ] },
    third: ["Stop ramipril for good and record ACE inhibitor intolerance", "acceptable", "Withholding now is right, but this was provoked by illness and an NSAID. Review restarting once he has recovered and his kidney function has settled, so the option is not lost.", "SPS ACE inhibitor monitoring; NICE NG203"],
    last: { prompt: "What safety-net advice do you give?", options: [
      ["Sick-day guidance for the future, paracetamol instead of NSAIDs, repeat U&Es in a few days, and urgent help if he passes little urine, cannot keep fluids down or becomes drowsy", "best", "He knows what to stop when unwell, what to avoid, when the next test is and which symptoms need same-day help.", "NICE NG148 · information for people at risk of AKI"],
      ["None needed once he feels better", "unsafe", "The same combination of illness, NSAID and ACE inhibitor can recur. Without advice he is likely to repeat it.", "NICE NG148"],
      ["Repeat bloods in a week, with no other advice", "acceptable", "A week is slow with potassium 5.4 and ongoing vomiting, and he needs to know what to do if he worsens.", "NICE NG148"],
    ] },
  },
  "severe-bp": {
    sex: "Female", summary: "Clinic BP 186/124 found at a routine check; no symptoms.",
    find: {
      symptoms: "No headache, visual disturbance, chest pain, breathlessness or confusion. Feels well.",
      examination: "Pulse 78 regular. Fundoscopy: no retinal haemorrhage or papilloedema. Heart sounds normal; no signs of heart failure.",
      home: "Repeat clinic BP 184/122 after 5 minutes' rest with the correct cuff.",
      bloods: "eGFR 78, potassium 4.3, sodium 139. Urine: no blood, ACR 2 mg/mmol. ECG: no left ventricular hypertrophy.",
      history: "No previous hypertension, kidney disease or diabetes. No palpitations, sweats or pallor to suggest phaeochromocytoma.",
      adherence: "Takes no medicines. Surprised, and asks whether it is dangerous.",
      lifestyle: "A stressful month at work; about 16 units of alcohol a week; little exercise.",
    },
    say: {
      symptoms: ["Any headache, blurred vision, chest pain or breathlessness?", "No, honestly, nothing. I feel completely normal."],
      adherence: ["What's going through your mind?", "I'm shocked. Is it dangerous? Should I be going to hospital?"],
    },
    first: { prompt: "BP is 180/120 or higher. What decides whether she needs same-day referral?", requires: ["symptoms", "examination"], options: [
      ["Retinal haemorrhage or papilloedema, life-threatening symptoms (new confusion, chest pain, heart failure, acute kidney injury) or suspected phaeochromocytoma", "best", "NICE reserves same-day specialist assessment for these red flags. Without them, look for target organ damage promptly in primary care.", `${NG136} · severe hypertension`],
      ["Nothing: severe BP without symptoms can wait for routine review", "unsafe", "BP at this level needs red flags excluded today, target organ damage assessed promptly and a repeat within 7 days.", `${NG136} · severe hypertension`],
      ["The number alone: refer everyone the same day", "acceptable", "Safer than under-referring, but NICE bases same-day referral on red flags, not the number. Without them she can be assessed in primary care.", `${NG136} · severe hypertension`],
    ] },
    why: "With no red flags and no target organ damage, NICE advises repeating clinic BP within 7 days. If target organ damage were found, consider starting drug treatment straight away without waiting for ABPM or HBPM.",
    third: ["Start antihypertensive treatment today and review in a week", "acceptable", "NICE supports immediate treatment when severe BP comes with target organ damage. She has none, so confirm within 7 days first; treating today is not wrong, but record why.", `${NG136} · severe hypertension`],
    last: { prompt: "What do you tell her before she leaves?", options: [
      ["Call 999 or come back the same day for chest pain, breathlessness, confusion, severe headache or visual loss; attend for a repeat BP within 7 days", "best", "She knows which symptoms change the plan and when her next check is. That is the safety-net for an asymptomatic severe reading.", `${NG136} · severe hypertension`],
      ["Nothing: avoid worrying her", "unsafe", "Without safety-net advice she may ignore the symptoms that would need same-day assessment.", `${NG136} · severe hypertension`],
      ["Book the repeat BP only", "acceptable", "The repeat is right, but she also needs to know what to do if symptoms develop before then.", `${NG136} · severe hypertension`],
    ] },
  },
  "pregnancy-planning": {
    sex: "Female", summary: "Hypertension controlled on ramipril 5 mg; asthma; planning a pregnancy.",
    find: {
      symptoms: "Feels well. No headaches or visual symptoms. Wants to know whether ramipril is safe in pregnancy.",
      examination: "Pulse 70 regular. BP 138/84. BMI 26.",
      home: "Home readings average 128/80 on ramipril.",
      bloods: "eGFR 92, potassium 4.2, sodium 139; urine ACR normal.",
      history: "Hypertension since age 31; secondary causes excluded. Asthma: preventer inhaler daily, salbutamol once or twice a week.",
      pregnancy: "Planning to conceive in the next few months; using condoms for now; pregnancy test negative. Not yet taking folic acid.",
      adherence: "Takes ramipril daily. Willing to change tablets before trying to conceive.",
      lifestyle: "Non-smoker; not drinking alcohol at present; walks daily.",
    },
    say: {
      symptoms: ["How have you been feeling?", "Really well. I just want to know if my tablet's safe before we start trying."],
      pregnancy: ["Where are you with your plans?", "We'd like to start trying in the next few months. We're using condoms for now, and I haven't started folic acid yet."],
    },
    first: { prompt: "Why does ramipril matter when she is planning a pregnancy?", requires: ["pregnancy", "meds"], options: [
      ["ACE inhibitors and ARBs increase the risk of congenital abnormalities if taken in pregnancy, so discuss changing treatment before she conceives", "best", "NICE asks you to tell women taking these medicines about the risk and to discuss alternatives with whoever manages their hypertension if they are planning pregnancy.", "NICE NG133 · pre-pregnancy advice; BNF ramipril"],
      ["It does not: ramipril is safe until the second trimester", "unsafe", "ACE inhibitors are avoided throughout pregnancy. Planning ahead prevents exposure in the early weeks before she knows she is pregnant.", "NICE NG133; BNF ramipril"],
      ["It matters only once she is pregnant: stop it then", "acceptable", "If she conceives on it, NICE says stop within 2 working days and offer an alternative. Changing before conception avoids early exposure.", "NICE NG133 · pre-pregnancy advice"],
    ] },
    why: "Labetalol is the usual first choice in pregnancy, but beta-blockers should be avoided in asthma; nifedipine is the usual alternative. Agree the switch through the pre-conception or obstetric pathway so her BP stays controlled before and during pregnancy.",
    third: ["Stop ramipril today with no replacement", "acceptable", "Stopping avoids exposure, but her BP still needs control before and during pregnancy. Agree a pregnancy-compatible alternative instead of leaving her untreated.", "NICE NG133 · chronic hypertension"],
    last: { prompt: "What else belongs in her pre-conception advice?", options: [
      ["Folic acid before conception, aspirin from 12 weeks because chronic hypertension raises pre-eclampsia risk, early booking, and to report a positive test promptly", "best", "NICE advises aspirin 75–150 mg daily from 12 weeks for women with chronic hypertension, with early antenatal referral.", "NICE NG133 · reducing the risk of hypertensive disorders"],
      ["None: antenatal care will cover it", "unsafe", "Folic acid works best started before conception, and she needs to know to report a positive test quickly while on any BP medicine.", "NICE NG133"],
      ["Folic acid only", "acceptable", "Right, but she also needs to know about aspirin from 12 weeks and early booking because of her hypertension.", "NICE NG133"],
    ] },
  },
  frailty: {
    sex: "Male", summary: "Aged 88 and frail, living with his daughter; on three BP medicines; two falls this month.",
    find: {
      symptoms: "Dizzy on standing, worst in the morning. Two falls this month: bruised hip, no head injury or blackout.",
      examination: "Seated 132/74 → standing 102/62 at 1 minute, with dizziness. Pulse 64 regular.",
      home: "No home readings. Clinic BP has been below 140/80 for the past year.",
      bloods: "Sodium 130 (low), potassium 3.3 (low), eGFR 44 (was 52).",
      history: "Moderate frailty; walks with a stick. Mild memory problems. No heart failure or stroke.",
      adherence: "His daughter fills a weekly box and he takes them all each morning. He would rather take fewer tablets.",
      lifestyle: "Drinks little so that he does not need the toilet at night. Eats small meals.",
    },
    say: {
      symptoms: ["Tell me about the falls.", "Both times I'd just got out of bed. I went dizzy and down I went. Bruised my hip, but I didn't hit my head."],
      adherence: ["How do you feel about your tablets?", "My daughter sorts them into a box and I take them all. I'd happily take fewer, if I'm honest."],
    },
    first: { prompt: "Which finding matters most today?", requires: ["examination", "bloods"], options: [
      ["The symptomatic postural drop of 30 mmHg with falls, alongside low sodium and potassium", "best", "A systolic fall of 20 mmHg or more on standing, with symptoms, is postural hypotension; NICE then bases targets on standing BP. Low sodium and potassium point to the diuretic.", `${NG136} · postural hypotension`],
      ["Seated BP 132/74: well controlled, so no change is needed", "unsafe", "The seated reading hides a standing BP of 102/62 with falls. Leaving treatment unchanged risks a serious injury.", `${NG136} · postural hypotension`],
      ["The eGFR of 44", "acceptable", "It matters and may reflect dehydration, but the falls and postural drop are the immediate risk.", "NICE NG203"],
    ] },
    why: "At 80 and over the clinic target is below 150/90, and NICE asks for clinical judgement in frailty. He is well below that seated and hypotensive standing, with electrolyte changes from the diuretic: reduce treatment, starting with indapamide, and recheck.",
    third: ["Stop all three medicines today", "acceptable", "Reducing treatment is right, but stopping everything at once loses benefit and makes it hard to see what helped. Change one at a time, starting with the likely culprit.", `${NG136} · frailty and multimorbidity; NICE NG56`],
    last: { prompt: "What review do you arrange?", options: [
      ["Repeat U&Es and lying and standing BP in 1–2 weeks, refer for a falls assessment, and agree goals with him and his daughter", "best", "Early bloods check that sodium and potassium recover; standing BP shows whether the change worked; a falls assessment addresses the other causes.", `${NG136} · frailty; NICE NG249 falls`],
      ["Annual review", "unsafe", "After changing treatment in someone with falls and abnormal electrolytes, a year is far too long.", `${NG136} · monitoring treatment`],
      ["Recheck BP in a month, without bloods", "acceptable", "BP review is needed, but sodium 130 and potassium 3.3 must be rechecked sooner.", "BNF indapamide"],
    ] },
  },
  "resistant-ckd": {
    sex: "Female", summary: "Type 2 diabetes and CKD stage 3b; BP above target on three medicines at full dose.",
    find: {
      symptoms: "No headaches, chest pain, breathlessness or ankle swelling. No dizziness on standing.",
      examination: "Standing BP 162/90; no postural drop. No oedema. Pulse 74 regular.",
      home: "Daytime ABPM average 154/90 on treatment.",
      bloods: "eGFR 34, potassium 4.9, sodium 135, urine ACR 45 mg/mmol, HbA1c 58.",
      history: "Type 2 diabetes for 12 years; CKD stage 3b with albuminuria. No snoring or daytime sleepiness. No NSAIDs or liquorice.",
      adherence: "Takes all three every morning; pharmacy records and a pill count agree.",
      lifestyle: "Has cut down salt; walks 20 minutes a day; non-smoker.",
    },
    say: {
      symptoms: ["Any headaches, breathlessness or dizziness?", "No. I feel all right, that's what's so frustrating."],
      adherence: ["Talk me through how you take your tablets.", "All three with breakfast, every single day. I've even brought the boxes so you can count them."],
    },
    first: { prompt: "Is this true resistant hypertension?", requires: ["home", "adherence", "meds"], options: [
      ["Yes: ABPM confirms it, on three drugs at optimal doses, with adherence checked and no interfering medicines", "best", "Resistant hypertension is BP above target on optimal tolerated doses of an ACE inhibitor or ARB, a CCB and a thiazide-like diuretic. NICE asks you to confirm it out of the clinic and check adherence first.", `${NG136} · step 4`],
      ["No: clinic readings are unreliable, so carry on", "unsafe", "The ABPM is an out-of-clinic measure and confirms she is above target. Carrying on leaves her kidneys and heart exposed.", `${NG136} · step 4`],
      ["Probably, but check for postural hypotension first", "acceptable", "Good practice: NICE asks for this before step 4. Her standing BP shows no drop, so resistance is confirmed.", `${NG136} · step 4`],
    ] },
    third: ["Add doxazosin while awaiting specialist advice", "acceptable", "With potassium above 4.5, an alpha-blocker or beta-blocker is NICE's step-4 alternative. Reasonable, but check for postural hypotension and agree it with the specialist team given her CKD.", `${NG136} · step 4`],
    last: { prompt: "What else needs attention in her diabetes and kidney disease?", options: [
      ["Check she has been offered an SGLT2 inhibitor and a statin, repeat U&Es and ACR, and review the nephrology referral criteria", "best", "With type 2 diabetes, CKD and albuminuria, kidney and cardiovascular protection go beyond BP.", "NICE NG203; NICE NG28"],
      ["Nothing: BP is the only problem", "unsafe", "Her eGFR of 34 with ACR 45 carries high renal and cardiovascular risk that BP control alone does not address.", "NICE NG203"],
      ["Repeat U&Es only", "acceptable", "Needed, but she should also be assessed for an SGLT2 inhibitor, a statin and referral.", "NICE NG203"],
    ] },
  },
  "amlodipine-oedema": {
    sex: "Male", summary: "Hypertension on amlodipine, increased to 10 mg two months ago; ankle swelling since.",
    find: {
      symptoms: "Both ankles swollen since the dose went up, worse by evening. No breathlessness, chest pain or calf pain.",
      examination: "Symmetrical pitting oedema to mid-shin. JVP not raised, chest clear, calves soft. Standing BP 148/90.",
      home: "HBPM average 146/88 (with missed doses).",
      bloods: "eGFR 78, potassium 4.3, sodium 139; urine ACR normal.",
      history: "No heart failure, kidney disease or liver disease.",
      lifestyle: "On his feet all day at work; moderate salt intake.",
    },
    say: {
      symptoms: ["Tell me about the swelling.", "Both ankles, since the dose went up. By the evening my socks leave a ridge. I'm not breathless or anything."],
      adherence: ["How often do you take the amlodipine now?", "Honestly? I skip it about three times a week when my ankles are bad."],
    },
    first: { prompt: "What is the most likely cause of his ankle swelling?", requires: ["symptoms", "examination"], options: [
      ["Dose-related amlodipine oedema: both sides, started after the increase, with no signs of heart failure or DVT", "best", "Ankle oedema is a common, dose-related effect of calcium-channel blockers. A clear time link and a normal examination make other causes unlikely.", "BNF amlodipine"],
      ["Heart failure: start furosemide", "unsafe", "He has no breathlessness, raised JVP or chest signs. A loop diuretic would treat a drug side effect with another drug.", "BNF amlodipine; NICE NG106"],
      ["Unclear: arrange an echocardiogram first", "acceptable", "If heart failure were suspected, NICE starts with an NT-proBNP blood test, then echocardiography by its level. With a clear drug trigger and normal examination, act on the drug first.", "NICE NG106"],
    ] },
    third: ["Reduce amlodipine to 5 mg and review", "acceptable", "This often eases the swelling, but his BP is already above target, so a second medicine will probably be needed. Agree a review date.", `${NG136}; BNF amlodipine`],
    last: { prompt: "How do you address the missed doses?", options: [
      ["Thank him for being honest, link the missed doses to the side effect, agree the new plan together and review home BP in about 4 weeks", "best", "Non-adherence here is a response to a side effect. Fixing the cause and agreeing the plan with him works better than instruction.", `${NG136} · supporting adherence; NICE NG5`],
      ["Tell him he must take it every day regardless", "unsafe", "Instruction without fixing the side effect usually leads to more missed doses and lost trust.", "NICE NG5 · medicines optimisation"],
      ["Change the medicine without discussing adherence", "acceptable", "The change may help, but if you do not talk about the missed doses, the same pattern can return with the next side effect.", "NICE NG5"],
    ] },
  },
  "albuminuric-ckd": {
    sex: "Male", summary: "Type 2 diabetes and CKD stage 3a with heavy albuminuria; on amlodipine 5 mg.",
    find: {
      symptoms: "No ankle swelling, breathlessness or urinary symptoms. No dizziness.",
      examination: "No oedema. Standing BP 150/90. Pulse 76 regular.",
      home: "HBPM average 146/88.",
      bloods: "Urine ACR 85 mg/mmol, confirmed on a second sample; eGFR 48, creatinine 126 µmol/L, potassium 4.4, sodium 138.",
      history: "Type 2 diabetes for 8 years, on metformin. CKD stage 3a. No visible haematuria.",
      adherence: "Takes amlodipine and metformin daily. Asks whether his kidneys are failing.",
      lifestyle: "Ex-smoker; a lot of salt from processed food; little exercise.",
    },
    say: {
      symptoms: ["Any swelling, breathlessness or change in your waterworks?", "No, nothing I've noticed."],
      adherence: ["What's your main worry today?", "Protein in the urine sounds serious. Are my kidneys failing?"],
    },
    first: { prompt: "What does an ACR of 85 mg/mmol change?", requires: ["bloods", "history"], options: [
      ["It makes an ACE inhibitor or ARB the priority and lowers the clinic BP target to below 130/80", "best", "With diabetes NICE offers an ACE inhibitor or ARB from an ACR of 3, titrated to the highest tolerated licensed dose. An ACR of 70 or more also sets a clinic target below 130/80.", "NICE NG203 · blood pressure control and renin–angiotensin blockade"],
      ["Nothing: increase the amlodipine as usual", "unsafe", "A CCB lowers BP but does not give the kidney protection of an ACE inhibitor or ARB, which albuminuria at this level calls for.", "NICE NG203"],
      ["Refer to nephrology and leave treatment unchanged meanwhile", "acceptable", "Check the referral criteria, but do not wait: start kidney-protective treatment now.", "NICE NG203 · referral criteria"],
    ] },
    third: ["Add indapamide to reach the BP target", "acceptable", "It lowers BP but does not give the kidney protection of an ACE inhibitor or ARB, which comes first with albuminuria.", "NICE NG203"],
    last: { prompt: "After starting an ACE inhibitor or ARB, what monitoring do you arrange?", options: [
      ["U&Es 1–2 weeks after starting and after each dose increase; continue if creatinine rises less than 30% (eGFR falls less than 25%); stop and seek advice if potassium reaches 6.0", "best", "A small early rise in creatinine is expected and acceptable. Larger changes, or potassium of 6.0 mmol/L or more, need the cause investigated and the drug stopped or reduced.", "NICE NG203 · monitoring renin–angiotensin blockade"],
      ["U&Es at the annual review", "unsafe", "Kidney function and potassium can change within days of starting. A year is too late to find a harmful rise.", "NICE NG203"],
      ["U&Es at 3 months", "acceptable", "Too late for the first check: the early test at 1–2 weeks is the one that catches a harmful rise.", "NICE NG203"],
    ] },
  },
  "supply-shortage": {
    sex: "Male", summary: "Hypertension well controlled on indapamide 1.5 mg modified-release; three tablets left.",
    find: {
      symptoms: "Feels well. No dizziness, cramps or gout.",
      examination: "Clinic BP 136/82; no postural drop.",
      home: "HBPM average 128/78: controlled.",
      bloods: "eGFR 70, potassium 4.1, sodium 138 (two months ago).",
      history: "Hypertension for six years. No diabetes, gout or kidney disease.",
      adherence: "Three tablets left. Has never missed a dose and is anxious about running out.",
      lifestyle: "Active; low alcohol intake.",
    },
    say: {
      symptoms: ["Any dizziness, cramps or other problems on it?", "No, it's suited me well."],
      adherence: ["How many tablets do you have left?", "Three. I've never missed one in six years, so I don't want to start now."],
    },
    first: { prompt: "What do you check before changing his medicine?", requires: ["meds", "adherence"], options: [
      ["The exact product and formulation, whether the shortage is national or local, how many doses remain, and whether a Serious Shortage Protocol applies", "best", "These four facts decide what is lawful and safe: a local gap may be solved by another pharmacy, a national one needs a prescribing decision.", "SPS Medicines Supply Tool; NHSBSA Serious Shortage Protocols"],
      ["Nothing: any diuretic will do", "unsafe", "Diuretics differ in dose, duration and effect on electrolytes. Swapping without checking risks loss of control or harm.", "BNF diuretics"],
      ["Ask him to try other pharmacies first", "acceptable", "That can solve a local gap, but with three doses left he needs a plan today, not a search.", "SPS Medicines Supply Tool"],
    ] },
    why: "Modified-release and immediate-release indapamide are different products and doses (1.5 mg MR, 2.5 mg standard). A switch is a prescribing decision: only a Serious Shortage Protocol lets a pharmacist supply an alternative without a new prescription. Act before his doses run out.",
    third: ["Prescribe indapamide 2.5 mg standard-release instead", "acceptable", "A common, reasonable switch, but it is a different formulation and dose. Confirm it is in stock, explain the change and recheck BP and U&Es afterwards.", "BNF indapamide; SPS Medicines Supply Tool"],
    last: { prompt: "What follow-up do you arrange after the switch?", options: [
      ["Tell him what has changed and why, recheck BP and U&Es in about 4 weeks, and record the reason so he can return to the original if supply resumes", "best", "A clear record and an early check make a forced switch safe and reversible.", "BNF indapamide; NICE NG5"],
      ["None: it is the same drug", "unsafe", "The formulation and dose differ, so control and electrolytes may change. He also needs to know his tablets will look different.", "BNF indapamide"],
      ["Recheck BP only", "acceptable", "BP is half of it: sodium and potassium should be rechecked after a change of diuretic preparation.", "BNF indapamide"],
    ] },
  },
  "pregnancy-26": {
    sex: "Female", summary: "26 weeks pregnant (first pregnancy); new severe hypertension with symptoms.",
    find: {
      symptoms: "Severe frontal headache since yesterday, flashing lights, pain under the ribs and one vomit. The baby has moved less today.",
      examination: "BP 164/112, repeat 162/110. Urine dipstick protein 2+. Epigastric tenderness, brisk reflexes, swollen face and hands.",
      home: "Booking BP was 112/70.",
      history: "First pregnancy. No previous hypertension, kidney disease or diabetes.",
      pregnancy: "26 weeks pregnant. Baby's movements reduced today. Obstetric team not yet contacted.",
    },
    say: {
      symptoms: ["Tell me about the headache and your vision.", "It's across the front and it won't shift with paracetamol. I keep seeing flashing lights, and there's a pain up under my ribs."],
      pregnancy: ["How has the baby been moving?", "Much less today. That's what really frightened me."],
    },
    first: { prompt: "What is the most likely diagnosis?", requires: ["symptoms", "examination"], options: [
      ["Pre-eclampsia with severe features: new hypertension after 20 weeks with proteinuria, symptoms and abnormal bloods", "best", "New hypertension after 20 weeks with proteinuria is pre-eclampsia. Headache, visual disturbance, epigastric pain, low platelets and raised ALT are features of severe disease.", "NICE NG133 · pre-eclampsia"],
      ["Migraine: treat the headache and review in a week", "unsafe", "A headache with BP 164/112 and proteinuria in pregnancy is pre-eclampsia until proved otherwise. A week's delay risks eclampsia.", "NICE NG133 · pre-eclampsia"],
      ["Gestational hypertension: book a day-unit appointment this week", "acceptable", "Proteinuria, symptoms and blood results make this more than gestational hypertension, and BP of 160/110 or more needs assessment today.", "NICE NG133 · severe hypertension"],
    ] },
    last: { prompt: "What do you do while arranging admission?", options: [
      ["Speak to the obstetric team now, arrange ambulance transfer, stay with her, and send her BP, urine result and symptoms with her", "best", "Direct contact gets her seen on arrival, and an ambulance is the safe transfer when severe features mean she could deteriorate or fit on the way.", "NICE NG133 · severe hypertension and pre-eclampsia"],
      ["Ask her to make her own way in when she can", "unsafe", "She could have a seizure or deteriorate in transit, and \"when she can\" turns an emergency into a delay.", "NICE NG133"],
      ["Give her a letter and ask a relative to drive her straight there", "acceptable", "Fast, but with severe features she could deteriorate on the way. Agree the transfer with the obstetric team; an ambulance is usually safer.", "NICE NG133"],
    ] },
  },
  "carehome-dysphagia": {
    sex: "Female", summary: "Care home resident; stroke three months ago with swallowing difficulty; two recent falls.",
    find: {
      symptoms: "Dizzy on standing; two falls, no injury. Coughs when swallowing tablets with water.",
      examination: "Seated 128/72 → standing 98/60 at 1 minute, with dizziness.",
      home: "Care home chart: seated systolic BP 118–130 over the past month.",
      bloods: "eGFR 42, sodium 131, potassium 3.5.",
      history: "Stroke three months ago with dysphagia. Speech and language therapy advises thickened fluids and no thin liquids. Has capacity for this decision.",
      lifestyle: "Eats a soft diet with supervision; drinks thickened fluids.",
    },
    say: {
      symptoms: ["What happens when you take your tablets?", "They stick, and the water makes me cough. It frightens me. And I've been dizzy getting up. I've fallen twice."],
      adherence: ["How would you like us to manage your tablets?", "I just want it to be safe. I don't mind them in food, as long as someone tells me."],
    },
    first: { prompt: "Before asking how to give the tablets, what should you ask?", requires: ["examination", "bloods"], options: [
      ["Whether she still needs each medicine: standing BP 98/60 with falls and low sodium suggests reducing treatment", "best", "A swallowing problem is a prompt for a medication review. Stopping a medicine she no longer needs solves the problem more safely than changing how it is given.", `${NG136} · frailty and multimorbidity; NICE NG56`],
      ["Nothing: crush them all into yoghurt", "unsafe", "Crushing a modified-release tablet releases the whole dose at once, and food texture must follow the swallowing assessment.", "SPS · crushing tablets and swallowing difficulties"],
      ["Which tablets come as liquids", "acceptable", "A useful next question, but first ask whether each medicine is still needed. Liquids must also suit her thickened-fluid plan.", "SPS · swallowing difficulties"],
    ] },
    why: "Modified-release indapamide must not be crushed: the whole dose is released at once. Her standing BP, falls and sodium of 131 point to stopping the diuretic. For medicines that continue, use a licensed formulation that fits the swallowing advice, with her consent and a clear MAR entry.",
    third: ["Ask the pharmacist to source liquid versions of all her medicines", "acceptable", "A licensed suitable formulation is right for medicines she still needs. First review whether each is needed, and check the liquids suit thickened fluids.", "SPS · swallowing difficulties; NICE SC1"],
    last: { prompt: "What do you record for the care home?", options: [
      ["Each medicine, its formulation and how to give it; her consent; that nothing is given covertly; BP and falls monitoring; and a review date", "best", "Staff can only give medicines safely from a clear written plan. Recording consent distinguishes agreed mixing with food from covert administration.", "NICE SC1 · managing medicines in care homes"],
      ["A verbal instruction to staff is enough", "unsafe", "Verbal instructions are lost between shifts and leave staff without authority for how they give each medicine.", "NICE SC1"],
      ["Update the MAR without recording consent", "acceptable", "The MAR must be right, but without her consent recorded, mixing medicines in food can look like covert administration.", "NICE SC1"],
    ] },
  },
  "context-black-48": {
    sex: "Female", summary: "New stage 2 hypertension confirmed on ABPM; no other conditions.",
    find: { ...stage2Find("Female", false), pregnancy: "Not pregnant and not planning a pregnancy.", lifestyle: "Cooks at home with little salt; walks to work; non-smoker.", "family-origin": originNote("Black African (Ghanaian)") },
    say: {
      symptoms: ["Any headaches, chest pain or problems with your sight?", "No, I feel fine. It was a surprise at the health check."],
      "family-origin": [originQ, "My family's from Ghana. I was born here, but both my parents are Ghanaian."],
    },
    first: { prompt: "Which facts decide her step 1 medicine?", requires: ["history", "family-origin"], options: [
      ["Her age, whether she has type 2 diabetes, and her self-reported family origin", "best", "NICE step 1 depends on three things: age under or over 55, type 2 diabetes, and Black African or African-Caribbean family origin. Ask; never assume.", `${NG136} · step 1 treatment`],
      ["Her appearance in the consultation", "unsafe", "Family origin is what the person tells you. Guessing from appearance is unreliable and disrespectful, and can lead to the wrong medicine.", `${NG136} · step 1 treatment`],
      ["Her age alone", "acceptable", "Age matters, but diabetes and family origin can each change the answer. At 48, her family origin decides here.", `${NG136} · step 1 treatment`],
    ] },
    third: ["Offer an ACE inhibitor instead", "acceptable", "Not contraindicated, but a CCB is NICE's first offer here. If renin–angiotensin blockade is needed later, NICE prefers an ARB for her family origin. Record why you departed.", `${NG136} · step 1 treatment`],
    last: { prompt: "What do you tell her about starting a calcium-channel blocker?", options: [
      ["Ankle swelling, flushing and headache are the common side effects; review BP in about 4 weeks; amlodipine needs no routine blood tests", "best", "Knowing what to expect makes her more likely to keep taking it and to report problems, instead of stopping quietly.", "BNF amlodipine; NICE NG136 · monitoring treatment"],
      ["No counselling or follow-up is needed", "unsafe", "Without a review you cannot tell whether BP is controlled, and unexplained side effects are a common reason people stop.", `${NG136} · monitoring treatment`],
      ["Review in 4 weeks without mentioning side effects", "acceptable", "The timing is right, but she should hear about ankle swelling from you before she notices it.", "BNF amlodipine"],
    ] },
  },
  "context-south-asian-48": {
    sex: "Male", summary: "New stage 2 hypertension confirmed on ABPM; no other conditions.",
    find: { ...stage2Find("Male", false), lifestyle: "Office work; little exercise; non-smoker; family meals are high in salt.", "family-origin": originNote("South Asian (Gujarati)") },
    say: {
      symptoms: ["Any headaches, chest pain or problems with your sight?", "No. I only found out because work offered a health check."],
      "family-origin": [originQ, "South Asian. My parents came over from Gujarat in the seventies."],
    },
    first: { prompt: "He asks whether being South Asian changes his tablet. What do you say?", requires: ["history", "family-origin"], options: [
      ["Not for step 1: under 55 without diabetes NICE offers an ACE inhibitor or ARB. His background does matter for cardiovascular risk scoring", "best", "There is no separate step 1 rule for South Asian family origin. QRISK3 does include it, because cardiovascular and diabetes risk is higher.", `${NG136} · step 1 treatment; NICE NG238 · risk assessment`],
      ["Yes: South Asian patients should start a CCB", "unsafe", "The CCB-first rule applies to people aged 55 or over, or of Black African or African-Caribbean family origin. Applying it here departs from guidance without a reason.", `${NG136} · step 1 treatment`],
      ["It makes no difference to anything", "acceptable", "Right for step 1, but his background is part of QRISK3 and should prompt a check for diabetes.", "NICE NG238 · risk assessment"],
    ] },
    third: ["Offer a CCB instead", "acceptable", "A reasonable alternative if an ACE inhibitor or ARB is unsuitable or not tolerated, but it is not the first offer under 55.", `${NG136} · step 1 treatment`],
    last: { prompt: "What monitoring goes with an ACE inhibitor?", options: [
      ["U&Es before starting, 1–2 weeks after starting and after each dose change; counsel on cough, dizziness, sick-day guidance and, rarely, facial swelling", "best", "Kidney function and potassium can change soon after starting. Angioedema is rare but needs emergency help, so he should know the signs.", "NICE NG203 · monitoring; BNF ramipril"],
      ["No blood tests unless he is unwell", "unsafe", "Rises in creatinine and potassium on an ACE inhibitor usually cause no symptoms until they are serious.", "BNF ramipril"],
      ["U&Es at the annual review", "acceptable", "Annual checks are part of long-term care, but the early test at 1–2 weeks is the one that finds a harmful rise.", "BNF ramipril"],
    ] },
  },
  "context-black-diabetes": {
    sex: "Male", summary: "Type 2 diabetes on metformin; new stage 2 hypertension confirmed on ABPM.",
    find: { ...stage2Find("Male", true), lifestyle: "Has cut down sugary drinks; plays five-a-side weekly; non-smoker.", "family-origin": originNote("Black African (Nigerian)") },
    say: {
      symptoms: ["Any headaches, chest pain or problems with your sight?", "No. The diabetes nurse picked it up at my review."],
      "family-origin": [originQ, "Black African. My family's Nigerian."],
    },
    first: { prompt: "Which fact takes priority in choosing step 1?", requires: ["history", "family-origin"], options: [
      ["Type 2 diabetes: NICE offers an ACE inhibitor or ARB at any age or family origin, and prefers an ARB for Black African or African-Caribbean family origin", "best", "Diabetes overrides the age and family-origin rule for step 1. Within that class, NICE prefers an ARB to an ACE inhibitor for his family origin.", `${NG136} · step 1 treatment`],
      ["Family origin: always a CCB", "unsafe", "The CCB-first rule is for people without type 2 diabetes. In diabetes, renin–angiotensin blockade comes first.", `${NG136} · step 1 treatment`],
      ["Age under 55: an ACE inhibitor", "acceptable", "The right class, but diabetes is the reason, and NICE prefers an ARB for his family origin.", `${NG136} · step 1 treatment`],
    ] },
    third: ["Offer an ACE inhibitor", "acceptable", "Acceptable: the ARB is a preference, not a rule. Angioedema with ACE inhibitors is more common in people of Black African or African-Caribbean family origin, so counsel him.", `${NG136} · step 1 treatment; BNF ACE inhibitors`],
    last: { prompt: "What follow-up fits an ARB in type 2 diabetes?", options: [
      ["U&Es 1–2 weeks after starting and after dose changes, clinic BP target below 140/90, and check his annual ACR and eye screening are up to date", "best", "ARBs need the same early kidney and potassium checks as ACE inhibitors. In diabetes, the annual ACR finds kidney involvement that would change his targets.", "NICE NG28 · blood pressure in type 2 diabetes; NICE NG203"],
      ["No blood tests unless he is unwell", "unsafe", "Kidney function and potassium can change without symptoms soon after starting an ARB.", "BNF losartan"],
      ["BP review only", "acceptable", "BP review is needed, but U&Es after starting and the annual kidney and eye checks are part of safe care.", "NICE NG28"],
    ] },
  },
  "context-age-58": {
    sex: "Female", summary: "New stage 2 hypertension confirmed on ABPM at age 58; no other conditions.",
    find: { ...stage2Find("Female", false), lifestyle: "Swims twice a week; cooks with soy sauce most days; non-smoker.", "family-origin": originNote("East Asian (Chinese)") },
    say: {
      symptoms: ["Any headaches, chest pain or problems with your sight?", "No, I feel well. I only came in for a routine check."],
      "family-origin": [originQ, "Chinese. I grew up in Hong Kong and moved here in my twenties."],
    },
    first: { prompt: "She asks whether her age changes the tablet. Does it?", requires: ["history"], options: [
      ["Yes: at 55 or over without type 2 diabetes, NICE offers a CCB first, whatever the family origin", "best", "From 55, a CCB is the step 1 offer for people without type 2 diabetes. Family origin does not change that.", `${NG136} · step 1 treatment`],
      ["No: everyone starts an ACE inhibitor", "unsafe", "An ACE inhibitor or ARB is the first offer under 55, or with type 2 diabetes. She is 58 without diabetes.", `${NG136} · step 1 treatment`],
      ["Yes, but I need her family origin first", "acceptable", "Asking is good practice, but at 55 or over without diabetes the step 1 offer is a CCB whatever the answer.", `${NG136} · step 1 treatment`],
    ] },
    third: ["Offer an ACE inhibitor", "acceptable", "Not the first offer at 55 or over without diabetes. If a CCB is not tolerated, for example because of oedema, NICE offers a thiazide-like diuretic.", `${NG136} · step 1 treatment`],
    last: { prompt: "At review her clinic BP is 150/92 on amlodipine 5 mg. What next?", options: [
      ["Check adherence and side effects, then increase the dose or move to step 2 by adding an ACE inhibitor, ARB or thiazide-like diuretic", "best", "Before each step, NICE asks you to check the medicine is being taken and tolerated. Step 2 then adds a second class.", `${NG136} · step 2 treatment`],
      ["Accept it: she is nearly 60", "unsafe", "The clinic target below 140/90 applies until 80. Leaving 150/92 untreated leaves avoidable risk.", `${NG136} · targets`],
      ["Switch amlodipine for an ACE inhibitor", "acceptable", "Switching is for intolerance. For a partial response, step 2 adds a second medicine.", `${NG136} · step 2 treatment`],
    ] },
  },
  "context-diabetes-liver": {
    sex: "Female", summary: "Raised blood pressure and a raised HbA1c found at a health check; no regular medicines.",
    find: { ...stage2Find("Female", false), bloods: "HbA1c 52 mmol/mol on a single sample. eGFR 96, potassium 4.2, sodium 139. Urine ACR 1.1 mg/mmol. ALT 38.", lifestyle: "Takeaways most nights; little exercise; about 10 units of alcohol a week; never smoked.", pregnancy: "Not pregnant. Has a contraceptive coil and is not planning a pregnancy. ACE inhibitors and ARBs must be avoided in pregnancy: discuss this when starting one.", "family-origin": originNote("African-Caribbean (Trinidadian)") },
    say: {
      symptoms: ["Any thirst, passing more urine, weight loss or blurred vision?", "No, none of that. A bit tired, but I work long hours."],
      "family-origin": [originQ, "African-Caribbean. My parents came from Trinidad."],
    },
    first: { prompt: "What must happen before step 1 is chosen?", requires: ["bloods", "symptoms"], options: [
      ["Repeat the HbA1c: one raised result without symptoms does not confirm diabetes, and diabetes decides the first blood pressure tablet", "best", "An HbA1c of 48 or more needs a second test when there are no symptoms. If diabetes is confirmed, step 1 is an ACE inhibitor or ARB, with an ARB preferred for her family origin.", "NICE PH38 1.5.7 · confirming type 2 diabetes"],
      ["Start a calcium channel blocker today for her family origin", "acceptable", "That fits African-Caribbean family origin without diabetes. Waiting a few days for the repeat HbA1c avoids choosing the wrong class.", `${NG136} · step 1 treatment`],
      ["Diagnose diabetes now and start metformin", "unsafe", "A single HbA1c without symptoms does not diagnose type 2 diabetes. Confirm it first.", "NICE PH38 1.5.7 · confirming type 2 diabetes"],
    ] },
    third: ["Offer an ACE inhibitor once diabetes is confirmed", "acceptable", "The right class. For African-Caribbean family origin an ARB is preferred, partly because angioedema with ACE inhibitors is more common.", `${NG136} · step 1 treatment`],
    last: { prompt: "What follow-up fits an ARB in new type 2 diabetes?", options: [
      ["U&Es 1–2 weeks after starting, blood pressure review in four weeks, and her annual diabetes checks including urine ACR and eye screening", "best", "ARBs need early kidney and potassium checks. New diabetes starts the annual checks that find kidney and eye problems early.", "NICE NG28; NICE NG136"],
      ["No blood tests unless she is unwell", "unsafe", "Kidney function and potassium can change without symptoms soon after starting an ARB.", "BNF losartan"],
      ["Blood pressure review only", "acceptable", "Needed, but the kidney blood test and the diabetes checks are part of safe care.", "NICE NG28"],
    ] },
  },
  "context-albuminuria": {
    sex: "Female", summary: "Type 2 diabetes and CKD stage 3a with heavy albuminuria; new stage 2 hypertension.",
    find: {
      symptoms: "No ankle swelling, breathlessness or urinary symptoms. Feels well.",
      examination: "Pulse regular. Standing BP 160/98; no postural drop. No oedema.",
      home: "Daytime ABPM average 156/96: stage 2.",
      bloods: "Urine ACR 85 mg/mmol, confirmed on a second sample; eGFR 48, creatinine 126 µmol/L, potassium 4.4, sodium 138.",
      history: "Type 2 diabetes for 10 years, on metformin. No cardiovascular disease or heart failure.",
      adherence: "Takes metformin every day. Asks whether the protein and the blood pressure are connected.",
      lifestyle: "Eats a lot of processed food; little exercise; non-smoker.",
      "family-origin": originNote("African-Caribbean (Jamaican)"),
    },
    say: {
      symptoms: ["Any swelling, breathlessness or change in your waterworks?", "No, nothing. I wouldn't have known anything was wrong."],
      "family-origin": [originQ, "Caribbean. My parents came from Jamaica."],
    },
    first: { prompt: "Which finding changes step 1 most?", requires: ["bloods", "history"], options: [
      ["Albuminuria with CKD: it makes renin–angiotensin blockade the priority, ahead of the age and family-origin rule", "best", "ACR 85 with eGFR 48 brings in the CKD guideline: an ACE inhibitor or ARB, a lower BP target and kidney monitoring.", "NICE NG203 · renin–angiotensin blockade; NICE NG136"],
      ["Her age of 58: a CCB, and ignore the urine result", "unsafe", "The age rule is for people without diabetes or albuminuric CKD. Ignoring ACR 85 misses the treatment that protects her kidneys.", "NICE NG203"],
      ["Her type 2 diabetes", "acceptable", "Diabetes also points to an ACE inhibitor or ARB, but ACR 85 with eGFR 48 adds a lower target and kidney monitoring.", "NICE NG203; NICE NG28"],
    ] },
    third: ["Start the ARB and refer to nephrology", "acceptable", "Starting the ARB is right. Referral depends on the criteria: ACR 70 or more usually warrants it unless it is known to be caused by diabetes and already treated.", "NICE NG203 · referral criteria"],
    last: { prompt: "What monitoring and target apply?", options: [
      ["U&Es 1–2 weeks after starting and after each increase, titrate to the highest tolerated dose, clinic target below 130/80, and offer an SGLT2 inhibitor", "best", "With ACR 70 or more the clinic target is below 130/80. Kidney protection also means the full tolerated dose and, in type 2 diabetes, an SGLT2 inhibitor once that dose is reached (NICE NG28, 2026).", "NICE NG203; NICE NG28"],
      ["No blood tests unless she is unwell", "unsafe", "With eGFR 48, creatinine and potassium must be checked early after starting an ARB.", "NICE NG203"],
      ["Clinic target below 140/90", "acceptable", "That is the CKD target when ACR is under 70. At 70 or more, NICE sets below 130/80.", "NICE NG203 · blood pressure targets"],
    ] },
  },
};

/**
 * Whether pregnancy is a relevant question for this fictional patient: women under 55 in cases 1–22.
 * Used to hide the pregnancy request, safety check, medicines and referral where they do not apply.
 */
export const pregnancyRelevantFor = (caseId: string): boolean => caseId === "foundation" || Boolean(rebuilds[caseId]?.find["pregnancy"]);
