// Hypertension "Help me decide" pathway navigator (released by the clinical lead, 28 Nov 2026): NICE NG136 (and NG203 for
// CKD targets) as one question at a time, on the shared engine (src/lib/navigator.ts). Summarised in our own
// words and linked, not copied; thresholds, steps and targets follow the existing hypertension content
// (Gem "hypertension-assessment", src/lib/treatment-context.ts stepOne, decision teaching). Drug chips name
// example drugs WITHOUT doses: the hypertension prescribing rules deliberately auto-approve no exact dose,
// so every chip says "check BNF". Family origin is self-reported, never inferred. Registered, with its own
// release switch, in src/lib/navigators.ts.
import { clinicalSources } from "./treatment-context";
import { releaseGovernance, type ReleaseSwitch } from "./topics";
import { treeHelpers, type NavChecklist, type NavDrugChip, type NavNode, type NavRecommendation, type NavSource, type NavTree } from "./navigator";

export const HTN_NAVIGATOR_CHECKED = "2026-11-28";

/**
 * Target organ damage made practical for a learner starting out: what to order at diagnosis and what each
 * test is looking for. Written once, shown wherever target organ damage comes up (visible on the
 * "Target organ damage?" question, behind a tap elsewhere). Summarised from NICE NG136 investigations.
 */
export const TOD_ROWS: NavChecklist["rows"] = [
  { test: "**Urine ACR** (early-morning sample)", lookFor: "Kidney damage: **ACR 3 mg/mmol or more** (albuminuria)" },
  { test: "**Urine dipstick**", lookFor: "**Blood (haematuria)**: a sign of kidney disease" },
  { test: "**Bloods: U&E with eGFR**", lookFor: "Kidney function: **eGFR below 60**; baseline **potassium** and **sodium** before an ACEi/ARB or diuretic" },
  { test: "**HbA1c**", lookFor: "**Diabetes** (48 mmol/mol or more)" },
  { test: "**Lipids** (total and HDL cholesterol)", lookFor: "Needed to work out **QRISK3** cardiovascular risk" },
  { test: "**Fundoscopy** (look at the back of the eye)", lookFor: "**Hypertensive retinopathy**: haemorrhages, exudates, papilloedema" },
  { test: "**12-lead ECG**", lookFor: "**Left ventricular hypertrophy (LVH)**; also note **AF** or other heart disease" },
];
const TOD_FOOTNOTE = "**Target organ damage** means damage to the **heart** (LVH), **kidneys** (albuminuria or a low eGFR) or **eyes** (retinopathy). Established CVD (MI, angina, stroke/TIA, peripheral arterial disease) is asked about separately.";
const TOD_SOURCE = "NICE NG136 (investigations for target organ damage); NICE NG203 (ACR and eGFR)";
const todChecklist = (collapsed: boolean): NavChecklist => ({
  title: "Target organ damage: what to order and what you're looking for",
  intro: collapsed ? undefined : "Order these **at diagnosis**. Any abnormal result below counts as target organ damage, and the bloods also feed the CVD risk score.",
  rows: TOD_ROWS, footnote: TOD_FOOTNOTE, source: TOD_SOURCE, collapsed,
});

/**
 * RELEASE SWITCH for this navigator (re-exported by src/lib/navigators.ts). Defined here so each
 * recommendation's governance follows the same value as the navigator itself.
 */
export const HYPERTENSION_NAVIGATOR_RELEASE = { status: "approved", on: "2026-11-28" } as ReleaseSwitch;

const src = (id: string, label: string, url: string): NavSource => ({ id, label, url });
export const htnSources = {
  ng136: src("ng136", "NICE NG136: Hypertension in adults", clinicalSources.nice.url),
  ng203: src("ng203", "NICE NG203: Chronic kidney disease", clinicalSources.ckd.url),
  ng133: src("ng133", "NICE NG133: Hypertension in pregnancy", "https://www.nice.org.uk/guidance/ng133"),
  ng106: src("ng106", "NICE NG106: Chronic heart failure", "https://www.nice.org.uk/guidance/ng106"),
  cks: src("cks-htn", "CKS: Hypertension", "https://cks.nice.org.uk/topics/hypertension/"),
  sps: src("sps-raas", "SPS: ACEi and ARB monitoring", clinicalSources.sps.url),
  ng238: src("ng238", "NICE NG238: CVD risk assessment", clinicalSources.risk.url),
} as const;
const { ng136, ng203, ng133, ng106, cks, sps, ng238 } = htnSources;

/** Example drugs, BNF-linked, no dose (BNF slugs not re-fetched in this build: confirm before release). */
const bnf = (id: string, name: string, slug: string): NavDrugChip => ({ id, text: name, href: `https://bnf.nice.org.uk/drugs/${slug}/` });
export const htnDrugs = {
  ramipril: bnf("ramipril", "Ramipril (ACEi)", "ramipril"),
  losartan: bnf("losartan", "Losartan (ARB)", "losartan-potassium"),
  amlodipine: bnf("amlodipine", "Amlodipine (CCB)", "amlodipine"),
  indapamide: bnf("indapamide", "Indapamide (thiazide-like)", "indapamide"),
  spironolactone: bnf("spironolactone", "Spironolactone", "spironolactone"),
  doxazosin: bnf("doxazosin", "Doxazosin (alpha-blocker)", "doxazosin"),
  bisoprolol: bnf("bisoprolol", "Bisoprolol (beta-blocker)", "bisoprolol-fumarate"),
} as const;
const { ramipril, losartan, amlodipine, indapamide, spironolactone, doxazosin, bisoprolol } = htnDrugs;
const DRUG_NOTE = "Example drugs only — **check the BNF** for dose, cautions and interactions.";

/** Lifestyle line in the "treat" recommendations, consistent with the hypertension Gem and quick questions. */
export const HTN_LIFESTYLE_LINE = "**Lifestyle for everyone**: less **salt** and **caffeine**, **alcohol** within limits, regular **activity**, healthy **weight**, **stop smoking**";
const lifestyle = { text: HTN_LIFESTYLE_LINE, source: "NICE NG136 (lifestyle)" };

const RAAS_CHECK = "**U&E, eGFR and potassium** before starting, then **1–2 weeks** after starting or each dose increase; review BP.";
const toStep1 = { label: "Next: choose step 1", to: "q-t2dm" };
const toTargets = { label: "Next: targets & review", to: "q-target" };
const toStepUp = { label: "Not at target? Step up", to: "q-step" };

type Rec = Omit<NavRecommendation, "kind" | "governance">;
/** Every recommendation carries draft governance (source, checked, reviewedBy, reviewDue). */
const rec = (r: Rec): NavRecommendation => ({ kind: "recommendation", ...r, governance: releaseGovernance(r.sources.map((s) => s.label).join("; "), HYPERTENSION_NAVIGATOR_RELEASE) });

export const htnStages = [
  { id: "confirm", label: "Confirm diagnosis", entry: "q-clinic" },
  { id: "stage", label: "Stage", entry: "q-stage" },
  { id: "treat", label: "Treat?" },
  { id: "step1", label: "Step 1", entry: "q-t2dm" },
  { id: "stepup", label: "Step up (2–4)", entry: "q-step" },
  { id: "targets", label: "Targets & review", entry: "q-target" },
];

const ORIGIN_HELP = "Self-reported: ask the person. Never infer it from appearance or name.";

export const htnNodes: NavNode[] = [
  // ---- Confirm diagnosis ----
  { kind: "question", id: "q-clinic", stage: "confirm", prompt: "What is the clinic blood pressure?", help: "Seated, arm supported, correct cuff; use the lower of the last two readings.",
    answers: [{ id: "lt140", label: "Below 140/90", next: "r-normal" }, { id: "ge140", label: "140/90 to 179/119", next: "r-abpm" }, { id: "ge180", label: "180/120 or higher", hint: "Systolic ≥180 or diastolic ≥120", next: "q-severe" }] },
  rec({ id: "r-normal", stage: "confirm", action: "**Not hypertension** on clinic readings.", check: "Recheck clinic BP at least every **5 years**; more often if close to **140/90**.",
    why: ["Clinic BP below 140/90 does not need out-of-office confirmation.", "Give lifestyle advice and assess CVD risk as usual."], sources: [ng136, cks] }),
  rec({ id: "r-abpm", stage: "confirm", action: "Offer **ABPM** to confirm; use **HBPM** if ABPM is unsuitable or not tolerated.", check: "Check for **target organ damage** and assess **CVD risk** while waiting.", checklist: todChecklist(true),
    why: ["Clinic BP alone does not confirm hypertension.", "HBPM: 2 readings at least 1 minute apart, morning and evening for 4–7 days; discard day 1 and average the rest."], sources: [ng136, cks], next: { label: "Next: stage with the ABPM/HBPM result", to: "q-stage" } }),
  { kind: "question", id: "q-severe", stage: "confirm", prompt: "Any of these today?", help: "Look at the fundi and ask about symptoms.",
    answers: [
      { id: "retina", label: "Retinal haemorrhage or papilloedema", next: "r-same-day" },
      { id: "symptoms", label: "Life-threatening symptoms", hint: "New confusion, chest pain, signs of heart failure or acute kidney injury", next: "r-same-day" },
      { id: "phaeo", label: "Suspected phaeochromocytoma", hint: "e.g. labile or postural BP, headache, palpitations, pallor, sweating", next: "r-same-day" },
      { id: "none", label: "None of these", next: "q-tod" },
    ] },
  rec({ id: "r-same-day", stage: "confirm", action: "**Refer** for **same-day specialist assessment**.", check: "Do not wait for ABPM or HBPM; document the findings and handover.",
    why: ["Clinic BP ≥180/120 with retinal haemorrhage or papilloedema, life-threatening symptoms or suspected phaeochromocytoma needs same-day specialist review."], sources: [ng136, cks] }),
  { kind: "question", id: "q-tod", stage: "confirm", prompt: "Target organ damage on investigation?", help: "Have any of the tests below come back abnormal?", checklist: todChecklist(false),
    answers: [{ id: "yes", label: "Yes", next: "r-severe-tod" }, { id: "no", label: "No", next: "r-severe-repeat" }] },
  rec({ id: "r-severe-tod", stage: "treat", action: "Consider **starting treatment straight away**, without waiting for ABPM/HBPM.", check: "Arrange early review of BP and the tests started today.", lifestyle,
    why: ["Severe BP with target organ damage: NG136 supports immediate drug treatment.", "Re-check for red flags at every contact; refer the same day if they appear."], sources: [ng136, cks], next: toStep1 }),
  rec({ id: "r-severe-repeat", stage: "confirm", action: "**Repeat clinic BP within 7 days**; investigate for target organ damage promptly.", check: "**Same-day review** if red flags appear in the meantime.", checklist: todChecklist(true),
    why: ["Severe BP without target organ damage or red flags: confirm and review within 7 days."], sources: [ng136, cks] }),

  // ---- Stage ----
  { kind: "question", id: "q-stage", stage: "stage", prompt: "What is the ABPM or HBPM average?", help: "Daytime ABPM average, or the HBPM average. Clinic BP is 140/90 or higher.",
    answers: [
      { id: "lt135", label: "Below 135/85", next: "r-not-confirmed" },
      { id: "s1", label: "135/85 to 149/94", hint: "Stage 1 (clinic 140/90–159/99)", next: "q-stage1-age" },
      { id: "s2", label: "150/95 or higher", hint: "Stage 2 (clinic 160/100 or higher)", next: "r-stage2" },
    ] },
  rec({ id: "r-not-confirmed", stage: "stage", action: "**Hypertension not confirmed**: lifestyle advice.", check: "Recheck clinic BP at least every **5 years**; more often if close to **140/90**.",
    why: ["Out-of-office average below 135/85 does not confirm hypertension.", "If there is target organ damage, look for other causes."], sources: [ng136] }),

  // ---- Treat? ----
  rec({ id: "r-stage2", stage: "treat", action: "**Stage 2**: offer drug treatment at **any age**, with lifestyle advice.", check: "Discuss benefits, harms and preferences; agree a review date.", lifestyle,
    why: ["NG136 offers drug treatment for stage 2 hypertension at any age.", "Under 40: consider specialist evaluation for secondary causes."], sources: [ng136, cks], next: toStep1 }),
  { kind: "question", id: "q-stage1-age", stage: "treat", prompt: "Stage 1: aged under 80?",
    answers: [{ id: "under80", label: "Under 80", next: "q-stage1-risk" }, { id: "80plus", label: "80 or over", next: "r-stage1-80" }] },
  { kind: "question", id: "q-stage1-risk", stage: "treat", prompt: "Any of these?", help: "Target organ damage, established CVD, renal disease, diabetes, or a QRISK 10-year risk of 10% or more.", checklist: todChecklist(true),
    answers: [{ id: "yes", label: "Yes", next: "r-stage1-treat" }, { id: "no", label: "None of these", next: "r-stage1-discuss" }] },
  rec({ id: "r-stage1-treat", stage: "treat", action: "**Discuss and offer** drug treatment with lifestyle advice.", check: "Explain the individual benefit, possible harms and the option of no treatment.", lifestyle,
    why: ["Stage 1, under 80, with target organ damage, CVD, renal disease, diabetes or QRISK ≥10% (NG136).", "A shared decision, not automatic prescribing."], sources: [ng136, ng238], next: toStep1 }),
  rec({ id: "r-stage1-discuss", stage: "treat", action: "**Lifestyle advice**; consider drug treatment if **under 60**.", check: "Review BP, lifestyle and CVD risk at least **annually**.", lifestyle,
    why: ["Under 60 with stage 1 and QRISK below 10%: drug treatment can be considered (NG136).", "Under 40: consider specialist evaluation for secondary causes."], sources: [ng136], next: toStep1 }),
  rec({ id: "r-stage1-80", stage: "treat", action: "**Consider** drug treatment if clinic BP is **over 150/90**.", check: "Measure **standing BP**; weigh frailty, falls and multimorbidity.", lifestyle,
    why: ["Stage 1 at 80 or over: consider treatment above 150/90 clinic BP (NG136).", "Use clinical judgement for frailty."], sources: [ng136], next: toStep1 }),

  // ---- Step 1 ----
  { kind: "question", id: "q-t2dm", stage: "step1", prompt: "Type 2 diabetes?", help: "CKD with ACR over 30 mg/mmol, heart failure or pregnancy follow their own guidance.",
    answers: [{ id: "yes", label: "Yes", next: "q-origin-dm" }, { id: "no", label: "No", next: "q-age55" }, { id: "other", label: "CKD with ACR >30, heart failure or pregnancy", next: "r-different" }] },
  { kind: "question", id: "q-origin-dm", stage: "step1", prompt: "Black African or African-Caribbean family origin?", help: ORIGIN_HELP,
    answers: [{ id: "yes", label: "Yes", next: "r-step1-arb" }, { id: "no", label: "No", next: "r-step1-raas" }] },
  { kind: "question", id: "q-age55", stage: "step1", prompt: "Aged 55 or over?",
    answers: [{ id: "yes", label: "Yes", next: "r-step1-ccb" }, { id: "no", label: "No", next: "q-origin" }] },
  { kind: "question", id: "q-origin", stage: "step1", prompt: "Black African or African-Caribbean family origin?", help: ORIGIN_HELP,
    answers: [{ id: "yes", label: "Yes", next: "r-step1-ccb" }, { id: "no", label: "No", next: "r-step1-raas" }] },
  rec({ id: "r-step1-raas", stage: "step1", action: "Offer an **ACE inhibitor** or an **ARB**.", drugs: [ramipril, losartan], drugNote: DRUG_NOTE, check: RAAS_CHECK,
    why: ["Type 2 diabetes at any age, or under 55 and not of Black African/African-Caribbean family origin (NG136).", "ARB if an ACE inhibitor is not tolerated (e.g. cough); never combine an ACEi with an ARB.", "Do not use in pregnancy or when planning one (NG133)."], sources: [ng136, sps], next: toStepUp }),
  rec({ id: "r-step1-arb", stage: "step1", action: "Offer an **ARB** in preference to an ACE inhibitor.", drugs: [losartan], drugNote: DRUG_NOTE, check: RAAS_CHECK,
    why: ["Type 2 diabetes: ACEi or ARB at any age (NG136).", "Self-reported Black African/African-Caribbean family origin: an ARB is preferred. A preference, not a contraindication to ACE inhibitors."], sources: [ng136, sps], next: toStepUp }),
  rec({ id: "r-step1-ccb", stage: "step1", action: "Offer a **calcium-channel blocker (CCB)**.", drugs: [amlodipine, indapamide], drugNote: `${DRUG_NOTE} Indapamide only if a CCB is unsuitable.`, check: "BP, **ankle oedema** and adherence; no routine electrolyte test for a CCB alone.",
    why: ["Aged 55 or over, or Black African/African-Caribbean family origin, without type 2 diabetes (NG136).", "CCB unsuitable (e.g. oedema, or heart failure or high risk of it): offer a **thiazide-like diuretic**."], sources: [ng136, cks], next: toStepUp }),
  rec({ id: "r-different", stage: "step1", action: "**Different pathway**: use the condition-specific guidance.", check: "Check the specific guideline before choosing a drug.",
    why: ["CKD with ACR over 30 mg/mmol: ACEi or ARB with renal and potassium monitoring (NG203).", "Heart failure: NG106.", "Pregnancy or planning: NG133; ACE inhibitors and ARBs are not used."], sources: [ng203, ng106, ng133, ng136] }),

  // ---- Step up (2–4) ----
  { kind: "question", id: "q-step", stage: "stepup", prompt: "Above target: what is the person taking now?", help: "First check adherence, measurement technique and lifestyle; confirm with ABPM/HBPM.",
    answers: [
      { id: "raas", label: "ACEi or ARB", next: "r-step2-raas" },
      { id: "ccb", label: "CCB", next: "r-step2-ccb" },
      { id: "two", label: "Two drugs", next: "r-step3" },
      { id: "three", label: "ACEi/ARB + CCB + thiazide-like", next: "q-resistant" },
    ] },
  rec({ id: "r-step2-raas", stage: "stepup", action: "Step 2: add a **CCB** or a **thiazide-like diuretic**.", drugs: [amlodipine, indapamide], drugNote: DRUG_NOTE, check: "**U&E, sodium and potassium** after adding a diuretic; review BP.",
    why: ["Step 2 for people already on an ACE inhibitor or ARB (NG136).", "Black African/African-Caribbean family origin: an ARB in preference to an ACEi when one is used."], sources: [ng136, cks], next: toTargets }),
  rec({ id: "r-step2-ccb", stage: "stepup", action: "Step 2: add an **ACE inhibitor**, an **ARB** or a **thiazide-like diuretic**.", drugs: [ramipril, losartan, indapamide], drugNote: DRUG_NOTE, check: RAAS_CHECK,
    why: ["Step 2 for people already on a CCB (NG136).", "Black African/African-Caribbean family origin: an ARB in preference to an ACEi."], sources: [ng136, sps], next: toTargets }),
  rec({ id: "r-step3", stage: "stepup", action: "Step 3: **ACEi or ARB + CCB + thiazide-like diuretic**.", drugs: [ramipril, losartan, amlodipine, indapamide], drugNote: DRUG_NOTE, check: "**U&E, eGFR, sodium and potassium** after each change; review BP.",
    why: ["Make sure the first two drugs are at optimal tolerated doses first (NG136)."], sources: [ng136, sps], next: { label: "Still above target? Step 4", to: "q-resistant" } }),
  { kind: "question", id: "q-resistant", stage: "stepup", prompt: "Confirmed resistant hypertension?", help: "Above target on optimal tolerated doses of 3 drugs, with adherence, ABPM/HBPM and postural BP checked.",
    answers: [{ id: "yes", label: "Confirmed", next: "q-potassium" }, { id: "no", label: "Not yet confirmed", next: "r-confirm-resistant" }] },
  rec({ id: "r-confirm-resistant", stage: "stepup", action: "**Confirm first**: adherence, **ABPM/HBPM** and **postural BP**.", check: "Review interfering medicines (e.g. **NSAIDs**), salt and alcohol; consider secondary causes.",
    why: ["Poor adherence, white-coat effect and postural drops can look like resistant hypertension (NG136)."], sources: [ng136, cks], next: { label: "Confirmed: check potassium", to: "q-potassium" } }),
  { kind: "question", id: "q-potassium", stage: "stepup", prompt: "Blood potassium level?",
    answers: [{ id: "le45", label: "4.5 mmol/L or lower", next: "r-spironolactone" }, { id: "gt45", label: "Above 4.5 mmol/L", next: "r-alpha-beta" }] },
  rec({ id: "r-spironolactone", stage: "stepup", action: "Step 4: **consider** adding low-dose **spironolactone**.", drugs: [spironolactone], drugNote: DRUG_NOTE, check: "**Sodium, potassium and renal function** within **1 month**, then as needed. Still above target on 4 drugs: **seek specialist advice**.",
    why: ["Confirmed resistant hypertension with potassium 4.5 mmol/L or lower (NG136).", "Caution with reduced eGFR (hyperkalaemia risk); CKD is not a reflex spironolactone case."], sources: [ng136, cks], next: toTargets }),
  rec({ id: "r-alpha-beta", stage: "stepup", action: "Step 4: **consider** an **alpha-blocker** or a **beta-blocker**.", drugs: [doxazosin, bisoprolol], drugNote: DRUG_NOTE, check: "**Postural BP** and falls risk (alpha-blocker); pulse (beta-blocker). Still above target on 4 drugs: **seek specialist advice**.",
    why: ["Confirmed resistant hypertension with potassium above 4.5 mmol/L (NG136).", "Alpha-blockers can cause first-dose and postural hypotension."], sources: [ng136, cks], next: toTargets }),

  // ---- Targets & review ----
  { kind: "question", id: "q-target", stage: "targets", prompt: "Which applies?",
    answers: [{ id: "under80", label: "Under 80", next: "r-target-under80" }, { id: "80plus", label: "80 and over", next: "r-target-80" }, { id: "ckd", label: "CKD with ACR 70 mg/mmol or more", next: "r-target-ckd" }] },
  rec({ id: "r-target-under80", stage: "targets", action: "Target clinic **below 140/90** (ABPM/HBPM **below 135/85**).", check: "**Postural BP** if type 2 diabetes or postural symptoms; at least **annual** review.",
    why: ["NG136 targets for adults under 80.", "Significant postural drop: base the target on standing BP."], sources: [ng136, cks] }),
  rec({ id: "r-target-80", stage: "targets", action: "Target clinic **below 150/90** (ABPM/HBPM **below 145/85**).", check: "Measure **standing and seated BP**; at least **annual** review.",
    why: ["NG136 targets for adults aged 80 and over.", "Use clinical judgement for frailty and multimorbidity."], sources: [ng136, cks] }),
  rec({ id: "r-target-ckd", stage: "targets", action: "Target clinic **below 130/80** (CKD, ACR **70 mg/mmol or more**).", check: RAAS_CHECK,
    why: ["NG203: ACR below 70 mg/mmol → clinic below 140/90; ACR 70 or more → below 130/80.", "Consider symptoms, standing BP, frailty and tolerance."], sources: [ng203, ng136, sps] }),
];

export const HTN_START = "q-clinic";

export const hypertensionTree: NavTree = {
  id: "hypertension", start: HTN_START, stages: htnStages, nodes: htnNodes,
  mapHint: "Already on treatment? Tap “Step up (2–4)” or “Targets & review”.",
  officialVisuals: [
    { label: "NICE NG136 recommendations", url: clinicalSources.nice.url },
    { label: "CKS: Hypertension", url: cks.url },
    { label: "NICE NG203 (CKD) recommendations", url: clinicalSources.ckd.url },
  ],
};

export const htnHelpers = treeHelpers(hypertensionTree);
