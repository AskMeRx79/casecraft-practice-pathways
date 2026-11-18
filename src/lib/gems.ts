// Quick Gems: one-page visual crib sheets. Educational summary only; clinical review pending.
// New topics are data-only additions: append a Gem with boxes and it renders in the shared A4 layout.
export type GemStage = { label: string; clinic: string; home: string; tone: "ok" | "gold" | "warn" | "alert" };
export type GemBox = {
  title: string;
  icon: "ask" | "measure" | "classify" | "alert" | "tests" | "target" | "pill";
  alert?: boolean;
  kind: "ask" | "list" | "stageTable" | "whoDrug" | "targetTable";
  note?: string;
  ask?: { heading: string; items: string[] }[];
  items?: string[];
  stageCols?: [string, string, string];
  stageLabel?: string;
  stages?: GemStage[];
  whoDrug?: { who: string; drug: string }[];
  targetCols?: [string, string, string];
  targets?: { who: string; clinic: string; home: string }[];
};
export type Gem = {
  id: string; title: string; subtitle: string; minutes: number; reviewed: string;
  boxes: GemBox[];
  sources: { label: string; url: string }[];
};

export const gems: Gem[] = [
  {
    id: "hypertension-assessment",
    title: "Hypertension assessment",
    subtitle: "One-page crib sheet for the consultation room",
    minutes: 2,
    reviewed: "Based on NICE NG136 (updated 2023) · clinical review pending",
    boxes: [
      { title: "Ask", icon: "ask", kind: "ask", ask: [
        { heading: "Symptoms", items: ["Headache, visual change", "Chest pain, breathlessness", "Dizziness on standing"] },
        { heading: "Medicines & lifestyle", items: ["NSAIDs, decongestants, steroids, combined pill", "Alcohol, smoking, salt, caffeine", "Activity and weight"] },
        { heading: "Context", items: ["Diabetes, CKD, CVD, heart failure", "Pregnancy or planning", "Family history; self-reported family origin"] },
      ] },
      { title: "Measure", icon: "measure", kind: "list", note: "Clinic ≥140/90 → confirm with ABPM (or HBPM if ABPM unsuitable).", items: ["Seated, arm supported, correct cuff", "Both arms first time: if difference >15 mmHg, repeat and use the higher arm", "If second reading differs a lot, take a third; record the lower of the last two", "Postural BP if dizzy, diabetic or aged 80+"] },
      { title: "Classify", icon: "classify", kind: "stageTable", stageLabel: "Blood pressure stages", stageCols: ["Stage", "Clinic", "ABPM/HBPM avg"], stages: [
        { label: "Normal", clinic: "<140/90", home: "<135/85", tone: "ok" },
        { label: "Stage 1", clinic: "140/90–159/99", home: "135/85–149/94", tone: "gold" },
        { label: "Stage 2", clinic: "160/100–179/119", home: "≥150/95", tone: "warn" },
        { label: "Severe", clinic: "≥180 systolic or ≥120 diastolic", home: "—", tone: "alert" },
      ] },
      { title: "Same-day specialist referral", icon: "alert", kind: "list", alert: true, items: ["≥180/120 with retinal haemorrhage or papilloedema", "New confusion, chest pain, signs of heart failure or acute kidney injury", "Suspected phaeochromocytoma"] },
      { title: "Check for organ damage", icon: "tests", kind: "list", items: ["Urine ACR + dipstick for haematuria", "U&E, eGFR", "HbA1c and lipids (QRISK)", "Fundoscopy", "12-lead ECG"] },
      { title: "When to treat", icon: "target", kind: "list", items: ["Stage 2: offer treatment at any age", "Stage 1 and under 80: if target organ damage, CVD, renal disease, diabetes or QRISK ≥10%", "Always: lifestyle advice"] },
      { title: "First step (without contraindications)", icon: "pill", kind: "whoDrug", note: "Family origin is self-reported. Confirm doses with BNF.", whoDrug: [
        { who: "T2DM (any age/origin)", drug: "ACEi or ARB (ARB preferred if Black African/African-Caribbean origin)" },
        { who: "No T2DM, under 55, not Black African/African-Caribbean", drug: "ACEi or ARB" },
        { who: "No T2DM, 55+ or Black African/African-Caribbean origin", drug: "CCB" },
        { who: "CKD with ACR >30, heart failure, pregnancy", drug: "Different pathway — check specific guidance" },
      ] },
      { title: "Targets", icon: "target", kind: "targetTable", targetCols: ["Age", "Clinic", "ABPM/HBPM"], targets: [
        { who: "Under 80", clinic: "<140/90", home: "<135/85" },
        { who: "80 and over", clinic: "<150/90", home: "<145/85" },
      ] },
    ],
    sources: [{ label: "NICE NG136", url: "https://www.nice.org.uk/guidance/ng136" }, { label: "CKS Hypertension", url: "https://cks.nice.org.uk/topics/hypertension/" }],
  },
  {
    id: "type-2-diabetes-review",
    title: "Type 2 diabetes review",
    subtitle: "One-page crib sheet for the annual review or a new diagnosis",
    minutes: 2,
    reviewed: "Based on NICE NG28 and NG19 · clinical review pending",
    boxes: [
      { title: "Ask", icon: "ask", kind: "ask", ask: [
        { heading: "Symptoms", items: ["Thirst, passing urine often", "Tiredness, blurred vision, weight loss", "Recurrent infections or slow healing", "Hypoglycaemia episodes if on insulin/sulfonylurea"] },
        { heading: "Medicines & lifestyle", items: ["Current glucose-lowering medicines and adherence", "Steroids or antipsychotics", "Activity, weight, smoking, alcohol", "Driving if at risk of hypoglycaemia"] },
        { heading: "Context", items: ["CVD, heart failure, CKD", "Pregnancy or planning", "Foot and eye screening status", "Self-monitoring and sick-day knowledge"] },
      ] },
      { title: "Measure", icon: "measure", kind: "list", note: "HbA1c reflects the last 2–3 months; it can mislead with anaemia, haemoglobin variants or recent transfusion.", items: ["HbA1c", "Weight, BMI and waist", "Blood pressure", "Feet: look, feel pulses, test sensation"] },
      { title: "Diagnose", icon: "classify", kind: "stageTable", stageLabel: "Diagnostic levels", stageCols: ["Test", "Diagnostic level", "No symptoms?"], stages: [
        { label: "HbA1c", clinic: "≥48 mmol/mol (6.5%)", home: "Repeat to confirm", tone: "warn" },
        { label: "Fasting glucose", clinic: "≥7.0 mmol/L", home: "Repeat to confirm", tone: "warn" },
        { label: "Random glucose", clinic: "≥11.1 mmol/L with symptoms", home: "Confirm with another test", tone: "warn" },
        { label: "Below these", clinic: "Not diagnostic", home: "Consider non-diabetic hyperglycaemia", tone: "ok" },
      ] },
      { title: "Act the same day", icon: "alert", kind: "list", alert: true, items: ["Suspected DKA or HHS: vomiting, dehydration, drowsiness, ketones — same-day hospital", "New foot ulcer, infection or suspected Charcot — urgent foot protection team referral", "Symptomatic severe hyperglycaemia — do not wait for the annual review"] },
      { title: "Checks at diagnosis and review", icon: "tests", kind: "list", items: ["Urine ACR and eGFR", "Lipids (QRISK)", "Foot check: skin, pulses, sensation, deformity", "Retinal screening referral (at diagnosis, then recall)", "Blood pressure"] },
      { title: "When to start or step up", icon: "target", kind: "list", items: ["Offer metformin at diagnosis alongside lifestyle change", "Review HbA1c response and step up if above the individualised target", "Consider an SGLT2 inhibitor early with CVD, heart failure or CKD", "Always: structured education, diet, activity, smoking cessation"] },
      { title: "First step (without contraindications)", icon: "pill", kind: "whoDrug", note: "Confirm doses, renal thresholds and interactions with the BNF before prescribing.", whoDrug: [
        { who: "Most adults", drug: "Standard-release metformin, titrated gradually" },
        { who: "CVD, heart failure or CKD", drug: "Add an SGLT2 inhibitor alongside metformin" },
        { who: "eGFR below 30", drug: "Metformin not recommended — seek specialist advice" },
        { who: "Pregnancy or planning", drug: "Different pathway (NICE NG3) — refer promptly" },
      ] },
      { title: "HbA1c targets", icon: "target", kind: "targetTable", targetCols: ["Situation", "Target", "Note"], targets: [
        { who: "Lifestyle alone, or one drug not causing hypoglycaemia", clinic: "48 mmol/mol (6.5%)", home: "Relax if frail or limited life expectancy" },
        { who: "Drugs that can cause hypoglycaemia", clinic: "53 mmol/mol (7.0%)", home: "Individualise to the person" },
      ] },
    ],
    sources: [
      { label: "NICE NG28", url: "https://www.nice.org.uk/guidance/ng28" },
      { label: "NICE NG19 (diabetic foot)", url: "https://www.nice.org.uk/guidance/ng19" },
      { label: "CKS Type 2 diabetes", url: "https://cks.nice.org.uk/topics/diabetes-type-2/" },
    ],
  },
];
export const getGem = (id: string) => gems.find((g) => g.id === id);
