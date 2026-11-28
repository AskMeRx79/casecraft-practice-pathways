import { contrastContexts, stepOne } from "./treatment-context";
import { evidenceSources, type Decision, type DecisionOption } from "./data";

export type DecisionStatus = "Appropriate" | "Needs improvement" | "Unsafe";
export interface DecisionTeaching { status: DecisionStatus; why: string; preferred: string; alternative: string; steps: string[]; alternatives: { choice: string; reason: string }[] }
export const initiationFacts = {
  foundation: { age: 48, clinic: [154, 96], abpm: [146, 92], risk: 12 },
  firstPrescription: { age: 58, clinic: [164, 100], abpm: [156, 96] },
};
export function hypertensionStage(clinic: number[], abpm: number[]) {
  if ((clinic[0] >= 160 || clinic[1] >= 100) && (abpm[0] >= 150 || abpm[1] >= 95)) return 2;
  if ((clinic[0] >= 140 || clinic[1] >= 90) && (abpm[0] >= 135 || abpm[1] >= 85)) return 1;
  return 0;
}
export const ng136Evidence = evidenceSources.find(s => s.id === "nice-ng136");
export const firstPrescriptionPlan = [
  "Confirm stage 2 hypertension: clinic 164/100 and daytime ABPM 156/96; discuss treatment alongside lifestyle, benefits, harms and preferences.",
  "Review medicines, allergies, contraindications, renal function/electrolytes, comorbidities including type 2 diabetes, and ethnicity/family origin before selecting a step-1 class.",
  "A CCB is an appropriate first-line option for many adults aged 55 or over without type 2 diabetes. It is not universal: check individual suitability, current guidance and the real local formulary. No numeric dose is verified here.",
  "Counsel on adherence, dizziness and drug-specific adverse effects; set BP and side-effect follow-up with a named clinician. Add renal/electrolyte monitoring when the chosen drug requires it.",
  "Document the agreed plan, conditional dose/product verification and follow-up; explain when and where to seek urgent help for chest pain, acute breathlessness, confusion or new neurological symptoms.",
];
export function decisionTeaching(caseId: string, d: Decision, selected: DecisionOption): DecisionTeaching {
  const best = d.options.find(o => o.quality === "best");
  const status: DecisionStatus = selected.quality === "best" ? "Appropriate" : selected.quality === "unsafe" ? "Unsafe" : "Needs improvement";
  let why = selected.feedback;
  let steps = d.steps ?? ["Review the information requested and the case-specific risks.", "Agree a person-centred plan within your scope, using the cited evidence.", "Document monitoring, follow-up and safety-netting appropriate to this case."];
  let alternative = "A verification discussion can help if it has a named owner, suitable urgency and a safe interim plan; it must not delay necessary care.";
  let preferred = best ? `${best.text}. ${best.feedback.replace(/^\s*Correct[.:!]?\s*/i, "")}` : "Seek case-specific educator review; no preferred option is configured.";
  const reasons: Record<string, string> = {};
  if (caseId === "foundation" && d.id === "f1") {
    why = "Clinic BP 154/96 is raised, but this is a diagnosis decision, not yet a decision to start a medicine. Repeat with correct technique and confirm usual BP outside the clinic; treatment from clinic readings alone risks unnecessary BP lowering. Waiting six months leaves diagnosis and risk assessment unresolved.";
    preferred = "Arrange ABPM; use structured HBPM if unsuitable. Hypertension is confirmed with clinic BP ≥140/90 and daytime ABPM/HBPM average ≥135/85. Check red flags and baseline risk in parallel.";
    alternative = "HBPM is an accepted alternative if ABPM is unsuitable or not tolerated; repeat clinic BP alone is not equivalent confirmation.";
    steps = ["Repeat clinic BP with correct cuff, seated rest and measurement technique.", "Arrange ABPM: use the daytime average and confirmation threshold ≥135/85 mmHg.", "If ABPM is unsuitable, use HBPM: 2 readings at least 1 minute apart, morning and evening for 4–7 days; discard day 1 and average the rest.", "Assess red flags and target-organ damage; obtain urine ACR/haematuria, HbA1c, electrolytes, creatinine/eGFR, lipids, ECG and fundoscopy.", "Discuss findings, lifestyle and the next review; document confirmation arrangements and urgent safety-net advice, not an automatic prescription."];
    Object.assign(reasons, { a: "Out-of-office confirmation is preferred; HBPM is the accepted fallback to ABPM.", b: "Starting solely from clinic BP 154/96 bypasses confirmation and may cause avoidable hypotension.", c: "Six-month clinic-only review delays diagnosis; it does not establish usual BP." });
  } else if (caseId === "foundation" && d.id === "f2") {
    why = "Daytime ABPM 146/92 confirms stage 1, not stage 2: clinic readings are below 160/100 and ABPM is below 150/95. At age 48 with QRISK3 12%, NICE NG136 supports a discussion of drug therapy alongside lifestyle. This is an offer and shared decision, not automatic prescribing.";
    preferred = "Discuss treatment plus lifestyle based on confirmed BP, QRISK3 12% and preferences. Explain the individual cardiovascular benefit, possible harms and option of no treatment before agreeing a plan.";
    alternative = "A further timely shared discussion before selecting a medicine is acceptable if risk, benefits, preferences and an agreed review are documented; indefinite lifestyle-only follow-up without a treatment discussion is not equivalent.";
    steps = ["Record confirmed stage 1: clinic 154/96, daytime ABPM 146/92; review baseline tests and target-organ damage.", "Explain QRISK3 12% and discuss antihypertensive treatment plus lifestyle under NG136.", "Explore preferences, benefit–harm balance and the option of no treatment; agree rather than impose the prescribing decision.", "If treatment is chosen, assess first-line eligibility, contraindications, medicines and product/dose verification within scope.", "Set drug-dependent monitoring and BP follow-up, document the shared plan and safety-net advice; if undecided, agree a timely further discussion."];
    Object.assign(reasons, { a: "This is the preferred risk-informed shared treatment discussion, not mandatory prescribing.", b: "Indefinite lifestyle-only advice without discussing drug therapy fails to address the elevated cardiovascular risk.", c: "A timely, documented second discussion is acceptable but needs an owned follow-up, not an open-ended delay." });
  } else if (caseId === "first-prescription") {
    why = "At age 58, clinic 164/100 with daytime ABPM 156/96 confirms stage 2 hypertension. Unlike the Foundation stage-1 discussion, NG136 supports offering treatment alongside lifestyle for persistent stage 2. Baseline checks and shared decision-making still precede a person-specific choice.";
    preferred = "Offer a suitable step-1 agent after shared decision, eligibility and baseline review; verify the starting dose and arrange follow-up. A CCB can be appropriate at age ≥55 without type 2 diabetes, but age alone does not determine the drug.";
    steps = firstPrescriptionPlan;
    Object.assign(reasons, { safe: "This is the preferred approach after eligibility, shared decision and conditional product verification.", unsafe: "Prescribing without baseline checks or shared decision can miss contraindications, interactions or an unsuitable treatment choice.", review: "Time-bound senior/pharmacy verification is acceptable when needed, but must include an owned interim plan and not indefinitely postpone stage-2 treatment." });
  }
  const context=contrastContexts[caseId];
  if(context){
    const rule=stepOne(context);
    why=`The same clinic 164/100 and ABPM 156/96 confirm stage 2. ${rule.why}`;
    preferred=`Discuss ${rule.preferred.toLowerCase()} alongside lifestyle after contraindication, medicine, renal/electrolyte and shared-decision review. No numeric dose is verified.`;
    alternative=context.blackAfricanCaribbean && (context.diabetes||context.albuminuria)?"ACEi is not automatically contraindicated. A reasoned ACEi alternative or disease-specific departure requires educator review; the automated training gate validates only the preferred ARB proposal, not every possible alternative.":"If the preferred class is unsuitable, check NG136 intolerance and disease-specific guidance and obtain educator review; do not substitute blindly.";
    steps=["Confirm stage 2 and discuss benefits, harms and patient preferences.","Ask and document self-reported family origin; confirm diabetes, albuminuria, CVD/HF and pregnancy relevance without using the portrait as evidence.",`Review eligibility and current product sources before offering ${rule.preferred.toLowerCase()}; real formulary and dose verification remain required.`,rule.class==="ccb"?"Arrange BP/side-effect review within 4 weeks in this training plan; discuss dizziness and ankle swelling.":"Check baseline renal function, potassium and sodium; repeat renal/potassium testing in 1–2 weeks after ACEi/ARB initiation or dose change, earlier if higher risk under SPS guidance; review BP within a month.","Document reasoning, shared decisions, named follow-up and urgent symptom safety-netting."];
  }
  return { status, why, preferred, alternative, steps, alternatives: d.options.filter(o => o.id !== selected.id).map(o => ({ choice: o.text, reason: reasons[o.id] ?? `${o.feedback} ${o.consequence}` })) };
}