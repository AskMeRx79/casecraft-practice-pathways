// Seeded, fictional prototype data. No real patient-identifiable information.
export type RoleId = "learner" | "advisor" | "supervisor";
export type ReviewStatus = "current" | "review_due" | "archived";
export type SourceKind = "current" | "local" | "journal";

export interface Profession { id: string; name: string; advisorTitle: string }
export interface User { id: string; name: string; professionId: string; role: RoleId; region: string; organisation: string }
export interface EvidenceSource {
  id: string; publisher: "NICE" | "BNF" | "SPS" | "MHRA" | "emc" | "Journal" | "Flexylen";
  title: string; kind: SourceKind; version: string; lastReviewed: string; status: ReviewStatus;
  summary: string; keyPoints: string[]; offline: boolean;
}
export type ActionCategory = "Ask" | "Examine" | "Check Medicines" | "Check Observations" | "Check Results" | "Review History";
export interface CaseAction { id: string; category: ActionCategory; label: string; finding: string; transcript?: { who: "learner" | "patient"; text: string }[]; key?: boolean; flag?: "alert" }
export interface DecisionOption { id: string; text: string; quality: "best" | "acceptable" | "unsafe"; feedback: string; consequence: string }
export interface Decision { id: string; prompt: string; context: string; requires: string[]; options: DecisionOption[]; evidence: string[] }
export interface CaseStep { id: string; title: string; decisionId?: string }
export interface ClinicalCase {
  id: string; title: string; fictional: true; patient: { name: string; age: number; sex: string; summary: string };
  initialFacts: { label: string; value: string }[]; steps: CaseStep[]; actions: CaseAction[]; decisions: Decision[];
  minutes: number; competencies: string[]; status: ReviewStatus;
}
export interface Competency { id: string; name: string; description: string }
export interface AssessmentQuestion { id: string; domain: string; stem: string; options: string[]; correct: number; explanation: string; transfer?: boolean }
export interface Mission { id: string; caseId: string; title: string; task: string; competencyId: string }
export interface LearnResource { id: string; format: "Clinical Pearl" | "Clinical Refresher" | "Applied CPD"; minutes: string; title: string; goal: string; linkedCase: string; points: string[] }
export interface RecallPrompt { id: string; caseId: string; dueInDays: number; question: string; options: string[]; correct: number; explanation: string }
export interface HintLadder { decisionId: string; coachQuestions: string[]; hints: string[]; consultant: { text: string; sources: string[] } }

export const professions: Profession[] = [
  { id: "pharm", name: "Clinical Pharmacist", advisorTitle: "Senior Clinical Pharmacist" },
  { id: "nurse", name: "Practice Nurse", advisorTitle: "Nurse Consultant" },
  { id: "physio", name: "First Contact Physiotherapist", advisorTitle: "Consultant Physiotherapist" },
];

export const currentUser: User = { id: "u1", name: "Amara Okafor", professionId: "pharm", role: "learner", region: "North West", organisation: "Example Primary Care Network" };

export const evidenceSources: EvidenceSource[] = [
  { id: "nice-ng136", publisher: "NICE", title: "Hypertension in adults: diagnosis and management (NG136)", kind: "current", version: "Updated Nov 2023", lastReviewed: "2026-09-02", status: "current", offline: true,
    summary: "Targets, ABPM/HBPM use, stepwise treatment and review of adults with hypertension.",
    keyPoints: ["Clinic target <140/90 mmHg for adults under 80; HBPM/ABPM target <135/85 mmHg.", "Measure standing and seated BP in people with symptoms of postural hypotension, diabetes or aged 80+.", "Check adherence before stepping up treatment.", "Use HBPM averages to guide titration when white-coat effect is suspected."] },
  { id: "bnf-amlodipine", publisher: "BNF", title: "Amlodipine – monograph", kind: "current", version: "BNF online, Oct 2026", lastReviewed: "2026-10-10", status: "current", offline: false,
    summary: "Dosing, cautions and side effects of amlodipine.",
    keyPoints: ["Usual dose 5 mg once daily, max 10 mg.", "Common: ankle oedema, flushing, dizziness.", "Interacts with simvastatin (limit simvastatin to 20 mg)."] },
  { id: "bnf-ramipril", publisher: "BNF", title: "Ramipril – monograph", kind: "current", version: "BNF online, Oct 2026", lastReviewed: "2026-10-10", status: "current", offline: false,
    summary: "ACE inhibitor dosing, monitoring and cautions.",
    keyPoints: ["Monitor renal function and electrolytes before, and 1–2 weeks after, starting or increasing dose.", "Hypotension risk increased with diuretics and volume depletion.", "Dry cough is a common reason for non-adherence."] },
  { id: "sps-ace-monitoring", publisher: "SPS", title: "Monitoring ACE inhibitors and ARBs", kind: "current", version: "v3.1", lastReviewed: "2026-04-18", status: "review_due", offline: true,
    summary: "Practical monitoring guidance for renin–angiotensin system drugs.",
    keyPoints: ["Rise in creatinine up to 30% or eGFR fall <25% is usually acceptable.", "Stop/review if potassium ≥6.0 mmol/L.", "Consider sick-day guidance."] },
  { id: "mhra-falls", publisher: "MHRA", title: "Drug Safety Update: antihypertensives and falls risk in older adults", kind: "current", version: "DSU 2024", lastReviewed: "2026-06-01", status: "current", offline: true,
    summary: "Safety considerations for postural hypotension and falls in people taking antihypertensives.",
    keyPoints: ["Ask about dizziness on standing.", "Review timing and combination of BP-lowering drugs.", "Report suspected ADRs via the Yellow Card scheme."] },
  { id: "emc-indapamide", publisher: "emc", title: "Indapamide 2.5 mg tablets – SmPC", kind: "current", version: "SmPC rev. 2025", lastReviewed: "2026-03-14", status: "current", offline: false,
    summary: "Summary of product characteristics for indapamide.",
    keyPoints: ["May cause hyponatraemia and hypokalaemia.", "Orthostatic hypotension listed as uncommon adverse effect."] },
  { id: "journal-hbpm", publisher: "Journal", title: "Home BP telemonitoring and medication titration in primary care (2025)", kind: "journal", version: "Lancet, 2025", lastReviewed: "2026-01-20", status: "current", offline: true,
    summary: "RCT finding self-monitoring with structured titration improved control without increased adverse events.",
    keyPoints: ["Self-monitoring with titration lowered systolic BP by ~3.5 mmHg at 12 months.", "Interpret as a single study; check alignment with NICE."] },
  { id: "flex-qr-postural", publisher: "Flexylen", title: "Quick reference: postural BP measurement", kind: "local", version: "v1.4", lastReviewed: "2026-08-15", status: "current", offline: true,
    summary: "Step-by-step standing BP technique and interpretation.",
    keyPoints: ["Seated/lying for 5 minutes, then stand and measure at 1 and 3 minutes.", "Drop ≥20 mmHg systolic or ≥10 mmHg diastolic is significant.", "Ask about symptoms during measurement."] },
  { id: "flex-qr-archived", publisher: "Flexylen", title: "Quick reference: 2019 BP thresholds (superseded)", kind: "local", version: "v0.9", lastReviewed: "2023-02-01", status: "archived", offline: false,
    summary: "Archived. Retained for audit only.", keyPoints: ["Do not use – superseded by v1.4 bundle."] },
];

export const competencies: Competency[] = [
  { id: "assessment", name: "Assessment", description: "Gathers the right information before acting." },
  { id: "reasoning", name: "Clinical reasoning", description: "Weighs findings to form a safe working judgement." },
  { id: "pharmacology", name: "Pharmacology", description: "Applies medicine knowledge to the individual." },
  { id: "monitoring", name: "Monitoring", description: "Plans appropriate follow-up tests and reviews." },
  { id: "safety", name: "Safety-netting", description: "Explains red flags and what to do if things change." },
  { id: "documentation", name: "Documentation", description: "Records decisions clearly and defensibly." },
];

export const hypertensionCase: ClinicalCase = {
  id: "htn-david", title: "Hypertension Medication Review", fictional: true, minutes: 25, status: "current",
  competencies: competencies.map((c) => c.id),
  patient: { name: "David", age: 62, sex: "Male", summary: "Booked for a routine hypertension medication review with the practice pharmacist." },
  initialFacts: [
    { label: "Clinic BP today", value: "158/94 mmHg (seated, repeat 154/92)" },
    { label: "Pulse", value: "72 bpm, regular" },
    { label: "Current medicines", value: "Ramipril 10 mg OD · Amlodipine 10 mg OD · Atorvastatin 20 mg ON" },
    { label: "Reason for review", value: "Annual review; clinic BP above target" },
  ],
  steps: [
    { id: "s1", title: "Gather information" },
    { id: "s2", title: "Interpret BP", decisionId: "d1" },
    { id: "s3", title: "Medicines plan", decisionId: "d2" },
    { id: "s4", title: "Monitoring & safety", decisionId: "d3" },
    { id: "s5", title: "Debrief" },
  ],
  actions: [
    { id: "a-homebp", category: "Ask", label: "Do you check your blood pressure at home?", key: true,
      finding: "Home BP diary (7 days, AM/PM): average 136/84 mmHg.",
      transcript: [{ who: "learner", text: "Do you check your blood pressure at home at all?" }, { who: "patient", text: "Yes, my daughter bought me a machine. I wrote them down — they're usually around the 130s." }] },
    { id: "a-adherence", category: "Ask", label: "How are you getting on taking your tablets?", key: true,
      finding: "Takes all three in the morning. Occasionally misses amlodipine 'on busy days' (~1 per week).",
      transcript: [{ who: "learner", text: "How are you getting on with your tablets day to day?" }, { who: "patient", text: "I take them all with breakfast. Maybe miss the amlodipine once a week if I'm rushing." }] },
    { id: "a-postural", category: "Ask", label: "Any dizziness when you stand up?", key: true, flag: "alert",
      finding: "Light-headed on standing most mornings for ~2 months; one near-fall on the stairs.",
      transcript: [{ who: "learner", text: "Do you ever feel dizzy or light-headed, for example when you stand up?" }, { who: "patient", text: "Now you mention it… most mornings. I nearly went down the stairs a few weeks back." }] },
    { id: "a-lifestyle", category: "Ask", label: "Ask about lifestyle (salt, alcohol, smoking)",
      finding: "Ex-smoker (10 yrs). ~14 units alcohol/week. Trying to reduce salt.",
      transcript: [{ who: "learner", text: "Can we talk a bit about diet, alcohol and smoking?" }, { who: "patient", text: "Stopped smoking ten years ago. A few pints at the weekend. I've cut back on salt." }] },
    { id: "a-standing", category: "Examine", label: "Measure standing BP", key: true, flag: "alert",
      finding: "Seated 154/92 → standing (1 min) 128/80, (3 min) 132/82. Systolic drop 26 mmHg with light-headedness." },
    { id: "a-ankles", category: "Examine", label: "Check ankles for oedema", finding: "Mild bilateral pitting ankle oedema." },
    { id: "a-meds", category: "Check Medicines", label: "Reconcile medicines incl. OTC", key: true,
      finding: "Recently started OTC ibuprofen 400 mg TDS for knee pain (3 weeks). Also takes tamsulosin 400 mcg started by urology 2 months ago." },
    { id: "a-obs", category: "Check Observations", label: "Review previous clinic readings", finding: "Last 3 clinic BPs: 150/90, 156/94, 158/94. BMI 29." },
    { id: "a-bloods", category: "Check Results", label: "Check U&Es and lipids", key: true,
      finding: "eGFR 64 (was 74 six months ago). K+ 4.9 mmol/L. Na+ 138. Total chol 4.6, HbA1c 41." },
    { id: "a-qrisk", category: "Check Results", label: "Check cardiovascular risk", finding: "QRISK3 18.4%. No established CVD." },
    { id: "a-history", category: "Review History", label: "Review medical history & recent letters", finding: "Hypertension (8 yrs). BPH – urology letter 2 months ago started tamsulosin. Osteoarthritis right knee. No diabetes, no CKD diagnosis." },
  ],
  decisions: [
    { id: "d1", prompt: "What would you do next with David's blood pressure?", context: "Clinic BP is 158/94. Decide how to interpret his control.",
      requires: ["a-homebp"], evidence: ["nice-ng136", "journal-hbpm"],
      options: [
        { id: "d1a", text: "Use the home BP average (136/84) alongside clinic readings — likely white-coat effect; BP near HBPM target.", quality: "best", feedback: "Correct. NICE uses a home target of <135/85. His home average is close to target, suggesting a white-coat component.", consequence: "You avoid unnecessary escalation and focus on why he feels dizzy." },
        { id: "d1b", text: "Clinic BP is above 140/90 — BP is uncontrolled.", quality: "unsafe", feedback: "Clinic BP alone over-estimates his true BP. Without considering HBPM you risk over-treatment.", consequence: "Escalating now could worsen his postural symptoms." },
        { id: "d1c", text: "Request 24-hour ABPM before deciding anything.", quality: "acceptable", feedback: "Reasonable, but he already has a valid 7-day HBPM record which is acceptable for review.", consequence: "Delays the review by weeks without much extra value." },
      ] },
    { id: "d2", prompt: "What would you do next with his medicines?", context: "Consider his symptoms, new medicines and results.",
      requires: ["a-postural", "a-meds"], evidence: ["mhra-falls", "bnf-ramipril", "flex-qr-postural", "emc-indapamide"],
      options: [
        { id: "d2a", text: "Add indapamide 2.5 mg to reach clinic target.", quality: "unsafe", feedback: "Adding a diuretic with postural hypotension and a near-fall increases falls risk. This is a critical safety error.", consequence: "Two weeks later David falls at home. ⚠ Critical decision." },
        { id: "d2b", text: "Discuss with prescriber: review tamsulosin timing (take at night), advise stopping regular ibuprofen and offer alternative analgesia; no escalation of antihypertensives.", quality: "best", feedback: "Excellent. Tamsulosin is a likely contributor to postural hypotension; NSAIDs raise BP and affect renal function. You address causes, not just numbers.", consequence: "At follow-up, dizziness has eased and eGFR has recovered." },
        { id: "d2c", text: "Reduce ramipril to 5 mg.", quality: "acceptable", feedback: "May help symptoms but ignores the likely contributors (tamsulosin, NSAID) and loses renal/CV benefit.", consequence: "Symptoms improve slightly; ibuprofen continues affecting eGFR." },
      ] },
    { id: "d3", prompt: "What monitoring and safety-netting would you plan?", context: "His eGFR has dropped and he is on an ACE inhibitor.",
      requires: ["a-bloods"], evidence: ["sps-ace-monitoring", "nice-ng136"],
      options: [
        { id: "d3a", text: "Repeat U&Es in 1–2 weeks after stopping ibuprofen, repeat standing BP and HBPM in 4 weeks; advise to sit/stand slowly and seek urgent help for falls, blackouts or chest pain.", quality: "best", feedback: "Well-structured monitoring and clear, specific safety-netting.", consequence: "David knows exactly what to watch for. Documentation is complete." },
        { id: "d3b", text: "Routine annual review — no extra monitoring.", quality: "unsafe", feedback: "A falling eGFR with an NSAID and ACE inhibitor needs earlier re-check.", consequence: "AKI risk is missed." },
        { id: "d3c", text: "Repeat bloods in 3 months.", quality: "acceptable", feedback: "Better than nothing, but too long given the recent change and NSAID exposure.", consequence: "Delayed detection of further decline." },
      ] },
  ],
};

export const hintLadders: HintLadder[] = [
  { decisionId: "d1", coachQuestions: ["Is a single clinic reading the best representation of David's usual BP?", "What other BP data could you ask him about?"],
    hints: ["Think about where BP is measured.", "NICE has a different target for home readings.", "Compare the HBPM average with the <135/85 home target."],
    consultant: { text: "Clinic BP can be inflated by white-coat effect. NICE NG136 recommends using HBPM or ABPM averages; the home target for under-80s is <135/85 mmHg. A 7-day average of 136/84 is close to target, so escalation is not indicated on BP grounds alone.", sources: ["nice-ng136", "journal-hbpm"] } },
  { decisionId: "d2", coachQuestions: ["What might explain feeling dizzy on standing?", "Have any medicines changed recently — including ones not prescribed by the practice?"],
    hints: ["Check the medicines reconciliation and recent letters.", "Alpha-blockers commonly cause first-dose and postural hypotension.", "NSAIDs can raise BP and reduce renal function, especially with ACE inhibitors."],
    consultant: { text: "Tamsulosin (alpha-blocker) is a recognised cause of orthostatic hypotension; night-time dosing can help. Regular ibuprofen antagonises antihypertensive effect and with an ACE inhibitor increases AKI risk. Escalating BP treatment in someone with a near-fall is a safety concern.", sources: ["mhra-falls", "bnf-ramipril", "flex-qr-postural"] } },
  { decisionId: "d3", coachQuestions: ["What has changed in his renal function?", "When should you recheck after removing a nephrotoxic medicine?"],
    hints: ["eGFR fell from 74 to 64.", "SPS suggests early recheck after changes affecting RAS drugs.", "Safety-netting should be specific: what, when, who to contact."],
    consultant: { text: "With NSAID + ACE inhibitor and a fall in eGFR, recheck U&Es within 1–2 weeks of stopping the NSAID. Re-measure standing BP and repeat HBPM to confirm the effect of changes. Give specific red flags.", sources: ["sps-ace-monitoring", "nice-ng136"] } },
];

export const assessmentQuestions: AssessmentQuestion[] = [
  { id: "q1", domain: "Monitoring", stem: "What is the NICE home BP (HBPM) target for an adult under 80 with treated hypertension?", options: ["<140/90 mmHg", "<135/85 mmHg", "<130/80 mmHg", "<150/90 mmHg"], correct: 1, explanation: "NICE NG136: HBPM/ABPM target <135/85 mmHg for under-80s (clinic <140/90)." },
  { id: "q2", domain: "Pharmacology", stem: "Which of David's medicines is the most likely contributor to his postural symptoms?", options: ["Atorvastatin", "Tamsulosin", "Ibuprofen", "Paracetamol"], correct: 1, explanation: "Alpha-blockers like tamsulosin commonly cause orthostatic hypotension." },
  { id: "q3", domain: "Safety", stem: "A standing BP drop indicating postural hypotension is defined as a systolic fall of at least:", options: ["10 mmHg", "15 mmHg", "20 mmHg", "30 mmHg"], correct: 2, explanation: "≥20 mmHg systolic (or ≥10 diastolic) on standing, per NICE." },
  { id: "q4", domain: "Monitoring", stem: "After stopping an NSAID in a patient on an ACE inhibitor whose eGFR has fallen, when should U&Es be rechecked?", options: ["1–2 weeks", "3 months", "6 months", "Only if symptomatic"], correct: 0, explanation: "Early recheck (1–2 weeks) confirms recovery and detects ongoing decline." },
  { id: "q5", domain: "Applied decision-making", transfer: true, stem: "New scenario: Margaret, 78, on amlodipine and losartan, clinic BP 146/88, HBPM 128/76, reports two falls this year. What is the most appropriate next step?", options: ["Add bendroflumethiazide", "Increase losartan", "Measure standing BP and consider de-escalation with the prescriber", "No action — BP is fine"], correct: 2, explanation: "HBPM is at target and she has falls: assess postural BP and consider reducing treatment burden. 'No action' misses the falls risk." },
];

export const missions: Mission[] = [
  { id: "m1", caseId: "htn-david", competencyId: "assessment", title: "Ask about postural symptoms", task: "During your next suitable hypertension review, ask specifically about postural symptoms and document standing BP where clinically appropriate." },
  { id: "m2", caseId: "htn-david", competencyId: "pharmacology", title: "Full OTC reconciliation", task: "In your next three medication reviews, explicitly ask about over-the-counter and hospital-initiated medicines." },
];

export const learnResources: LearnResource[] = [
  { id: "l1", format: "Clinical Pearl", minutes: "6 min", title: "Standing BP in 3 minutes", goal: "Spot postural hypotension", linkedCase: "htn-david", points: ["Measure after 1 and 3 minutes standing.", "Symptoms matter as much as numbers.", "Document both readings and symptoms."] },
  { id: "l2", format: "Clinical Pearl", minutes: "7 min", title: "Reading a home BP diary", goal: "Interpret home readings", linkedCase: "htn-david", points: ["Discard day 1, average the rest.", "Target <135/85 for under-80s.", "Check device validation and cuff size."] },
  { id: "l3", format: "Clinical Refresher", minutes: "14 min", title: "Medicines that raise BP or cause dizziness", goal: "Find hidden contributors", linkedCase: "htn-david", points: ["NSAIDs, decongestants, steroids raise BP.", "Alpha-blockers, nitrates, diuretics cause postural drops.", "Always ask about OTC and hospital-started items."] },
  { id: "l4", format: "Clinical Refresher", minutes: "12 min", title: "ACE inhibitor monitoring that's actually useful", goal: "Plan safe monitoring", linkedCase: "htn-david", points: ["Baseline and 1–2 weeks after change.", "Accept up to 30% creatinine rise.", "Sick-day guidance."] },
  { id: "l5", format: "Applied CPD", minutes: "28 min", title: "De-prescribing antihypertensives in frailty", goal: "Make shared de-escalation decisions", linkedCase: "htn-david", points: ["Balance falls vs CV risk.", "Use shared decision-making.", "Plan structured step-down with monitoring."] },
];

export const recallPrompt: RecallPrompt = { id: "r1", caseId: "htn-david", dueInDays: 10,
  question: "A patient on an alpha-blocker and ramipril reports morning light-headedness. Which single change is most likely to help first?",
  options: ["Switch ramipril to losartan", "Move the alpha-blocker to bedtime and reassess standing BP", "Add a diuretic", "Stop all antihypertensives"], correct: 1,
  explanation: "Bedtime dosing of alpha-blockers reduces orthostatic symptoms; reassess with standing BP." };

export interface AdvisorThread { id: string; learner: string; caseTitle: string; decision: string; status: "pending" | "answered" | "escalated"; thinking: string; wouldDo: string; unsure: string; submitted: string; reply?: string; advisorTitle: string }
export const seedThreads: AdvisorThread[] = [
  { id: "t1", learner: "Learner J.P.", caseTitle: "Hypertension Medication Review", decision: "Medicines plan", status: "pending", submitted: "2026-11-14T09:12:00Z", advisorTitle: "Senior Clinical Pharmacist",
    thinking: "Tamsulosin is causing postural drop.", wouldDo: "Suggest switching to bedtime dosing.", unsure: "Whether I should also reduce amlodipine." },
  { id: "t2", learner: "Learner R.K.", caseTitle: "Hypertension Medication Review", decision: "Monitoring & safety", status: "answered", submitted: "2026-11-12T14:00:00Z", advisorTitle: "Senior Clinical Pharmacist",
    thinking: "eGFR drop is from ibuprofen.", wouldDo: "Recheck in 3 months.", unsure: "Is 3 months too long?", reply: "Good reasoning on the cause. Given an ACE inhibitor plus NSAID, aim for 1–2 weeks after stopping ibuprofen." },
  { id: "t3", learner: "Learner S.M.", caseTitle: "Hypertension Medication Review", decision: "Interpret BP", status: "escalated", submitted: "2026-11-11T11:30:00Z", advisorTitle: "Senior Clinical Pharmacist",
    thinking: "Unsure how to weigh ABPM vs HBPM.", wouldDo: "Order ABPM.", unsure: "Local pathway for ABPM access.", reply: "Escalated to PCN clinical lead for local pathway clarification (educational query, not urgent clinical support)." },
];

export const cohort = [
  { id: "c1", name: "Learner A.O.", scores: { assessment: 82, reasoning: 74, pharmacology: 88, monitoring: 70, safety: 65, documentation: 78 }, cases: 4, assessment: 80, missions: 2, support: false },
  { id: "c2", name: "Learner J.P.", scores: { assessment: 55, reasoning: 48, pharmacology: 60, monitoring: 42, safety: 38, documentation: 50 }, cases: 2, assessment: 60, missions: 0, support: true },
  { id: "c3", name: "Learner R.K.", scores: { assessment: 90, reasoning: 86, pharmacology: 80, monitoring: 84, safety: 88, documentation: 92 }, cases: 6, assessment: 100, missions: 4, support: false },
  { id: "c4", name: "Learner S.M.", scores: { assessment: 68, reasoning: 62, pharmacology: 72, monitoring: 58, safety: 55, documentation: 66 }, cases: 3, assessment: 80, missions: 1, support: true },
  { id: "c5", name: "Learner L.T.", scores: { assessment: 76, reasoning: 70, pharmacology: 66, monitoring: 74, safety: 80, documentation: 72 }, cases: 3, assessment: 80, missions: 2, support: false },
];

export const modulePacks = [
  { id: "pack-htn", title: "Hypertension Medication Review", sizeMb: 18.4, contents: "Case, images, 4 quick references, assessment, reflection" },
  { id: "pack-ckd", title: "CKD & medicines (coming soon)", sizeMb: 14.1, contents: "Pre-release" },
];

export const sourceById = (id: string) => evidenceSources.find((s) => s.id === id)!;
export const PASS_THRESHOLD = 0.8;
export function scoreAttempt(answers: number[]) {
  const correct = assessmentQuestions.filter((q, i) => answers[i] === q.correct).length;
  return { correct, total: assessmentQuestions.length, pct: correct / assessmentQuestions.length, passed: correct / assessmentQuestions.length >= PASS_THRESHOLD };
}
