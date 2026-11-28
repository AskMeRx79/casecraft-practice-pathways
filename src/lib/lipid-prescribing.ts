// Deterministic lipid prescribing rules (DRAFT — pending clinical review). Pure functions only:
// no free text or AI output can pass or fail a prescription. Doses are the NICE/BNF guideline doses
// the cases teach; real prescribing must be verified against the current BNF/SPC.
import type { DrugChoice } from "./drug-choice";
import type { PrescriptionDraft, PrescribingResult } from "./prescribing";
import { lipidSources } from "./lipid-cases";

export const lipidDrugs = ["none", "atorvastatin", "simvastatin", "rosuvastatin", "pravastatin", "pitavastatin", "ezetimibe", "bempedoic acid", "bempedoic acid with ezetimibe", "inclisiran", "gemfibrozil"] as const;
export const statins = ["atorvastatin", "simvastatin", "rosuvastatin", "pravastatin", "pitavastatin"];
export const lipidSafetyChecks = ["allergy", "contraindications", "liver", "kidney", "pregnancy", "interactions", "muscle", "scope"];
export const lipidCheckLabels: Record<string, string> = { liver: "Liver (ALT)", muscle: "Muscle symptoms / CK", kidney: "Kidney (eGFR)" };
export const lipidReferrals = ["planned", "lipid-clinic", "hiv-team"];

/** Co-medications that drive interaction rules. */
export type Comed = "amlodipine" | "clarithromycin" | "cobicistat" | "ritonavir" | "ciclosporin" | "statin" | "simvastatin-over-40mg";

export interface LipidRxSpec {
  caseId: string;
  /** Accepted drug and its exact guideline strength in mg; null strength = record and verify, no number auto-approved. */
  accepted: { drug: string; mg: number | null }[];
  /** Drugs that need specialist/educator review rather than an automatic pass. */
  review: string[];
  plans: string[];
  required: string[];
  comeds: Comed[];
  monitorDays: number;
  monitoring: string[];
  counselling: string[];
  referral: string;
  recommended: string;
  sources: { label: string; url: string }[];
}

export const lipidRxSpecs: LipidRxSpec[] = [
  { caseId: "lipids-starting-statin", accepted: [{ drug: "atorvastatin", mg: 20 }], review: ["rosuvastatin", "pravastatin", "pitavastatin"], plans: ["initiate"], required: ["preferences", "muscle", "meds", "baseline", "qrisk"], comeds: ["amlodipine"], monitorDays: 90, monitoring: ["lipid", "ALT"], counselling: ["muscle"], referral: "planned", recommended: "Atorvastatin 20 mg tablets, one daily (NICE NG238 primary prevention)", sources: [lipidSources.ng238, lipidSources.bnfAtorvastatin] },
  { caseId: "lipids-familial-hypercholesterolaemia", accepted: [{ drug: "atorvastatin", mg: 80 }], review: ["rosuvastatin"], plans: ["initiate"], required: ["family", "examine", "lipids", "secondary", "meds", "history"], comeds: [], monitorDays: 90, monitoring: ["lipid", "ALT"], counselling: ["muscle", "pregnancy"], referral: "lipid-clinic", recommended: "Atorvastatin 80 mg tablets, one daily, while referring to the FH service (NICE CG71)", sources: [lipidSources.cg71, lipidSources.bnfAtorvastatin] },
  { caseId: "lipids-hiv-interactions", accepted: [{ drug: "pitavastatin", mg: null }, { drug: "pravastatin", mg: null }], review: ["atorvastatin", "rosuvastatin"], plans: ["initiate"], required: ["meds", "bloods", "qrisk", "concerns"], comeds: ["cobicistat"], monitorDays: 90, monitoring: ["lipid", "ALT"], counselling: ["muscle", "interaction"], referral: "hiv-team", recommended: "Pitavastatin or pravastatin after a Liverpool checker review, agreed with the HIV team (dose verified in BNF/SPC)", sources: [lipidSources.reprieve, lipidSources.liverpool] },
  { caseId: "lipids-ezetimibe-bempedoic", accepted: [{ drug: "ezetimibe", mg: 10 }], review: ["bempedoic acid with ezetimibe", "inclisiran"], plans: ["initiate", "titrate"], required: ["adherence", "intolerance", "meds", "lipids"], comeds: ["statin"], monitorDays: 90, monitoring: ["lipid"], counselling: ["adherence"], referral: "planned", recommended: "Ezetimibe 10 mg tablets, one daily, added to maximum tolerated statin (NICE TA385)", sources: [lipidSources.ta385, lipidSources.bnfEzetimibe] },
];

export const lipidRxFor = (caseId: string) => lipidRxSpecs.find((s) => s.caseId === caseId);

/** Strength in mg from free text such as "20 mg" or "20mg tablets"; undefined when absent. */
export function strengthMg(text: string) {
  const m = /(\d+(?:\.\d+)?)\s*mg\b/i.exec(text);
  return m ? Number(m[1]) : undefined;
}
const onceDaily = (text: string) => /\b(once (a )?daily|once a day|one daily|daily|od)\b/i.test(text);
const has = (text: string, term: string) => text.toLowerCase().includes(term.toLowerCase());

/**
 * Interaction rules for a proposed lipid drug. Critical = never pass. Review = cannot auto-pass.
 * Statements reflect BNF/SPC interaction warnings; exact dose caps must be checked in the BNF/SPC.
 */
export function lipidInteractions(drug: string, mg: number | undefined, comeds: Comed[]) {
  const critical: string[] = [], review: string[] = [];
  const boosted = comeds.includes("cobicistat") || comeds.includes("ritonavir");
  if (drug === "simvastatin" && boosted) critical.push("Simvastatin is contraindicated with ritonavir- or cobicistat-boosted HIV regimens (BNF/SPC): risk of rhabdomyolysis.");
  if (drug === "simvastatin" && comeds.includes("clarithromycin")) critical.push("Simvastatin is contraindicated with clarithromycin (BNF): suspend it during a macrolide course.");
  if (drug === "simvastatin" && comeds.includes("ciclosporin")) critical.push("Simvastatin is contraindicated with ciclosporin (BNF/SPC).");
  if (drug === "rosuvastatin" && comeds.includes("ciclosporin")) critical.push("Rosuvastatin is contraindicated with ciclosporin (SPC).");
  if (drug === "simvastatin" && comeds.includes("amlodipine") && (mg === undefined || mg > 20)) critical.push("With amlodipine, simvastatin must not exceed 20 mg daily (BNF/MHRA).");
  if (drug === "gemfibrozil" && comeds.includes("statin")) critical.push("Gemfibrozil with a statin markedly increases myopathy risk (BNF); NICE does not recommend fibrates for CVD prevention.");
  if (drug.startsWith("bempedoic") && comeds.includes("simvastatin-over-40mg")) critical.push("Bempedoic acid is contraindicated with simvastatin above 40 mg daily (SPC).");
  if (boosted && ["atorvastatin", "rosuvastatin"].includes(drug)) review.push(`${drug} exposure rises with boosted regimens: reduced dose only after a Liverpool checker review and HIV team agreement.`);
  return { critical, review: review.filter(Boolean) };
}

function verdict(spec: LipidRxSpec, d: PrescriptionDraft, critical: string[], review: string[]): DrugChoice {
  const selected = d.drug || "none";
  const evidence = spec.sources.map((s) => ({ title: s.label, url: s.url }));
  const make = (status: DrugChoice["status"], why: string): DrugChoice => ({ status, selected, recommended: spec.recommended, why, evidence });
  if (critical.length) return make("unsafe", critical[0]!);
  if (selected === "none") return make("incorrect", "A medicine is indicated in this case after the shared decision. Choose the case-appropriate drug.");
  if (spec.accepted.some((a) => a.drug === selected)) return make("correct", spec.recommended);
  if (review.length || spec.review.includes(selected)) return make("review", review[0] ?? "This option may be reasonable but is not the configured choice for this case; it needs educator or specialist review, not an automatic pass.");
  return make("incorrect", "This is not the guideline choice for this case. Check the cited NICE guidance and BNF.");
}

/** Mark a lipid training prescription. Every domain must score 100 and no critical rule may fire to pass. */
export function markLipidPrescription(caseId: string, d: PrescriptionDraft, sought: string[]): PrescribingResult {
  const spec = lipidRxFor(caseId);
  if (!spec) return { scores: {}, critical: ["No case-specific rubric configured"], feedback: [], passed: false, pct: 0, sources: [], educatorStatus: "No lipid rubric is set up for this case." };
  const mg = strengthMg(`${d.strength} ${d.dose}`);
  const { critical: interactionCritical, review } = lipidInteractions(d.drug, mg, spec.comeds);
  const critical: string[] = [...interactionCritical], feedback: string[] = [], scores: Record<string, number> = {};
  const score = (domain: string, ok: boolean, message: string, hard = false) => { scores[domain] = ok ? 100 : 0; if (!ok) { feedback.push(message); if (hard) critical.push(message); } };
  const drugChoice = verdict(spec, d, interactionCritical, review);
  const accepted = spec.accepted.find((a) => a.drug === d.drug);

  score("Assessment", spec.required.every((x) => sought.includes(x)), `Request the essential case information first: ${spec.required.filter((x) => !sought.includes(x)).join(", ") || "complete"}.`, true);
  score("Drug choice", drugChoice.status === "correct", drugChoice.why, drugChoice.status === "unsafe");
  score("Prescribing choice", spec.plans.includes(d.plan) && d.clinicalReason.trim().length >= 20, "Choose a case-appropriate action and record your clinical reasoning (at least a sentence).", true);
  const doseOk = Boolean(accepted) && (accepted!.mg === null ? mg !== undefined : mg === accepted!.mg);
  score("Dose / formulation", doseOk && /tablet/i.test(d.formulation) && onceDaily(d.frequency) && d.route === "oral" && /\d/.test(d.quantity) && d.doseVerified,
    accepted?.mg ? `Record ${d.drug === accepted.drug ? "" : `${accepted.drug} `}${accepted.mg} mg tablets, one daily, by mouth, with a quantity, and confirm BNF verification.` : "Record the strength in mg after checking the interaction checker and BNF/SPC, tablets once daily by mouth, a quantity, and confirm verification.", true);
  score("Safety checks", lipidSafetyChecks.every((x) => d.checks.includes(x)), `Complete the lipid safety checks: ${lipidSafetyChecks.filter((x) => !d.checks.includes(x)).join(", ") || "complete"}.`, true);
  score("Monitoring", d.monitorDays > 0 && d.monitorDays <= spec.monitorDays && spec.monitoring.every((t) => has(d.monitoring, t)) && d.followup.trim().length >= 12,
    `Plan ${spec.monitoring.join(" and ")} checks within ${spec.monitorDays} days (2–3 months) with a named follow-up.`, true);
  score("Counselling", d.shared && spec.counselling.every((t) => has(d.counselling, t)) && d.target.trim().length > 3, `Record the shared decision, a lipid target or response goal, and counselling on: ${spec.counselling.join(", ")}.`);
  score("Documentation", d.indication.trim().length > 5 && d.documentation.trim().length >= 35, "Document the indication, assessment, shared decision, monitoring and follow-up.");
  score("Escalation", d.referral === spec.referral, `Select the case pathway: ${spec.referral}.`, spec.referral !== "planned");

  const values = Object.values(scores);
  const pct = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const unique = [...new Set(critical)];
  return { drugChoice, scores, critical: unique, feedback, passed: drugChoice.status === "correct" && unique.length === 0 && values.every((x) => x === 100), pct, sources: spec.sources.map((s) => s.label), educatorStatus: "Draft lipid training rubric — pending clinical review; not a prescription." };
}
