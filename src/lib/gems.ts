// Quick Gems: one-page visual crib sheets. Educational summary only; clinical review pending.
export type GemStage = { label: string; clinic: string; home: string; tone: "ok" | "gold" | "warn" | "alert" };
export type Gem = {
  id: string; title: string; subtitle: string; minutes: number; reviewed: string;
  ask: { heading: string; items: string[] }[];
  measure: string[]; stages: GemStage[]; redFlags: string[]; tests: string[];
  treatWhen: string[]; firstStep: { who: string; drug: string }[]; targets: { who: string; clinic: string; home: string }[];
  sources: { label: string; url: string }[];
};

export const gems: Gem[] = [{
  id: "hypertension-assessment",
  title: "Hypertension assessment",
  subtitle: "One-page crib sheet for the consultation room",
  minutes: 2,
  reviewed: "Based on NICE NG136 (updated 2023) · clinical review pending",
  ask: [
    { heading: "Symptoms", items: ["Headache, visual change", "Chest pain, breathlessness", "Dizziness on standing"] },
    { heading: "Medicines & lifestyle", items: ["NSAIDs, decongestants, steroids, combined pill", "Alcohol, smoking, salt, caffeine", "Activity and weight"] },
    { heading: "Context", items: ["Diabetes, CKD, CVD, heart failure", "Pregnancy or planning", "Family history; self-reported family origin"] },
  ],
  measure: ["Seated, arm supported, correct cuff", "Both arms first time: if difference >15 mmHg, repeat and use the higher arm", "If second reading differs a lot, take a third; record the lower of the last two", "Postural BP if dizzy, diabetic or aged 80+"],
  stages: [
    { label: "Normal", clinic: "<140/90", home: "<135/85", tone: "ok" },
    { label: "Stage 1", clinic: "140/90–159/99", home: "135/85–149/94", tone: "gold" },
    { label: "Stage 2", clinic: "160/100–179/119", home: "≥150/95", tone: "warn" },
    { label: "Severe", clinic: "≥180 systolic or ≥120 diastolic", home: "—", tone: "alert" },
  ],
  redFlags: ["≥180/120 with retinal haemorrhage or papilloedema", "New confusion, chest pain, signs of heart failure or acute kidney injury", "Suspected phaeochromocytoma"],
  tests: ["Urine ACR + dipstick for haematuria", "U&E, eGFR", "HbA1c and lipids (QRISK)", "Fundoscopy", "12-lead ECG"],
  treatWhen: ["Stage 2: offer treatment at any age", "Stage 1 and under 80: if target organ damage, CVD, renal disease, diabetes or QRISK ≥10%", "Always: lifestyle advice"],
  firstStep: [
    { who: "T2DM (any age/origin)", drug: "ACEi or ARB (ARB preferred if Black African/African-Caribbean origin)" },
    { who: "No T2DM, under 55, not Black African/African-Caribbean", drug: "ACEi or ARB" },
    { who: "No T2DM, 55+ or Black African/African-Caribbean origin", drug: "CCB" },
    { who: "CKD with ACR >30, heart failure, pregnancy", drug: "Different pathway — check specific guidance" },
  ],
  targets: [{ who: "Under 80", clinic: "<140/90", home: "<135/85" }, { who: "80 and over", clinic: "<150/90", home: "<145/85" }],
  sources: [{ label: "NICE NG136", url: "https://www.nice.org.uk/guidance/ng136" }, { label: "CKS Hypertension", url: "https://cks.nice.org.uk/topics/hypertension/" }],
}];
export const getGem = (id: string) => gems.find((g) => g.id === id);
