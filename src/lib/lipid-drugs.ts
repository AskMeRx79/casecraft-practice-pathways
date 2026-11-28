// Shared lipid drug data (single source) for the Lipids Gem "Drugs & doses" card, the Lipids dose
// practice and the "Help me decide" navigator: drugs with BNF links, the NICE NG238 statin intensity
// bands, dose practice scenarios with deterministic scoring, and the official visuals to link.
// Summaries are in our own words; NHS England / NICE tables and graphics are linked, never copied.
// Every band, dose, slug and interaction line below is flagged for clinical verification before release.
import { lipidRxFor } from "./lipid-prescribing";
import { draftGovernance, releasedGovernance, type Governance } from "./topics";

/**
 * RELEASE SWITCH for the dose and statin-intensity content (Gem "Drugs & doses" card with its intensity
 * guide, the drug records and the dose practice). While `{ status: "draft" }`, learners never see it and
 * the educator view shows it with the draft badge. After clinical verification, change this ONE value to
 * `{ status: "approved", on: "YYYY-MM-DD" }` (the sign-off date). The dose practice and Help me decide also
 * sit inside the draft Lipids topic, which is released separately in src/lib/topics.ts.
 */
export type ReleaseSwitch = { status: "draft" } | { status: "approved"; on: string };
export const LIPID_DOSES_RELEASE = { status: "approved", on: "2026-11-28" } as ReleaseSwitch;

/** Governance for dose/intensity content, following the release switch above (or an explicit one, for tests). */
export const lipidDosesGovernance = (source: string, release: ReleaseSwitch = LIPID_DOSES_RELEASE): Governance =>
  release.status === "approved" ? releasedGovernance(source, release.on) : draftGovernance(source);

export const LIPID_DRUGS_CHECKED = "2026-11-28";
/** Destinations were not re-fetched in this build (no network); each link must be confirmed before release. */
export const NOT_REFETCHED = "Known destination; not re-fetched in this build — confirm before release";

export type LipidDrugId = "atorvastatin" | "rosuvastatin" | "simvastatin" | "pravastatin" | "fluvastatin" | "ezetimibe" | "bempedoic-acid";
export type Intensity = "low" | "medium" | "high";

export interface LipidDrug {
  id: LipidDrugId;
  /** Generic name as written on a prescription. */
  name: string;
  drugClass: string;
  bnfUrl: string;
  /** Tablet strengths offered as dose chips (mg). */
  strengths: number[];
  primary: string;
  secondary: string;
  /** Interaction flags only; wording always defers to the BNF/SPC and an interaction checker. */
  interactions: string[];
  renal: string;
  monitoring: string;
  source: string;
  checked: string;
  verification: string;
  governance: Governance;
}

const CHECK = "check BNF/SPC and interaction checker";
const LIPID_MONITORING = "Full lipid profile (non-HDL) and ALT at baseline, at 2–3 months and ALT at 12 months; CK only if muscle symptoms.";
const drug = (x: Omit<LipidDrug, "checked" | "verification" | "governance">): LipidDrug => ({ ...x, checked: LIPID_DRUGS_CHECKED, verification: NOT_REFETCHED, governance: lipidDosesGovernance(x.source) });

export const lipidDrugList: LipidDrug[] = [
  drug({ id: "atorvastatin", name: "Atorvastatin", drugClass: "Statin", bnfUrl: "https://bnf.nice.org.uk/drugs/atorvastatin/", strengths: [10, 20, 40, 80],
    primary: "**20 mg** once daily (QRISK3 ≥10%)", secondary: "**80 mg** once daily; lower if interactions, side-effect risk or preference",
    interactions: [`**Clarithromycin** and other macrolides — ${CHECK}`, `**Ciclosporin** — ${CHECK}`, `**Boosted antiretrovirals** (ritonavir, cobicistat) — ${CHECK} (Liverpool HIV checker)`, `**Fusidic acid** (systemic) — ${CHECK}`],
    renal: "**CKD**: start **20 mg**; increase if non-HDL falls <40% and eGFR ≥30 mL/min/1.73 m²; agree higher doses with a renal specialist if eGFR <30.",
    monitoring: LIPID_MONITORING, source: "NICE NG238; BNF atorvastatin" }),
  drug({ id: "rosuvastatin", name: "Rosuvastatin", drugClass: "Statin", bnfUrl: "https://bnf.nice.org.uk/drugs/rosuvastatin/", strengths: [5, 10, 20, 40],
    primary: "Alternative if atorvastatin unsuitable: **10 mg** (high intensity); lower start in some groups — check BNF/SPC", secondary: "Alternative high-intensity statin: **10–40 mg** — check BNF/SPC",
    interactions: [`**Ciclosporin** — ${CHECK}`, `**Boosted antiretrovirals** — ${CHECK} (Liverpool HIV checker)`, `**Gemfibrozil** — ${CHECK}`],
    renal: "Dose restrictions in renal impairment — check BNF/SPC before choosing a strength.",
    monitoring: LIPID_MONITORING, source: "NICE NG238; BNF rosuvastatin" }),
  drug({ id: "simvastatin", name: "Simvastatin", drugClass: "Statin", bnfUrl: "https://bnf.nice.org.uk/drugs/simvastatin/", strengths: [10, 20, 40, 80],
    primary: "Not first line: **20–40 mg** is medium intensity", secondary: "Not first line; **80 mg** is not recommended (myopathy risk)",
    interactions: [`**Clarithromycin** — ${CHECK}`, `**Amlodipine** (dose limit applies) — ${CHECK}`, `**Ciclosporin** — ${CHECK}`, `**Boosted antiretrovirals** — ${CHECK}`, `**Diltiazem, verapamil, amiodarone** — ${CHECK}`],
    renal: "Caution at higher doses in severe renal impairment — check BNF/SPC.",
    monitoring: LIPID_MONITORING, source: "NICE NG238; BNF simvastatin; MHRA" }),
  drug({ id: "pravastatin", name: "Pravastatin", drugClass: "Statin", bnfUrl: "https://bnf.nice.org.uk/drugs/pravastatin-sodium/", strengths: [10, 20, 40],
    primary: "Low intensity **10–40 mg**; an option where other statins interact — check BNF/SPC", secondary: "Low intensity: use only if higher-intensity statins are unsuitable",
    interactions: [`Fewer CYP3A4 interactions, but **ciclosporin** and others still apply — ${CHECK}`],
    renal: "Lower starting dose may be needed in renal impairment — check BNF/SPC.",
    monitoring: LIPID_MONITORING, source: "NICE NG238; BNF pravastatin sodium" }),
  drug({ id: "fluvastatin", name: "Fluvastatin", drugClass: "Statin", bnfUrl: "https://bnf.nice.org.uk/drugs/fluvastatin/", strengths: [20, 40, 80],
    primary: "Low intensity **20–40 mg**; 80 mg is medium intensity", secondary: "Rarely used: lower intensity than atorvastatin",
    interactions: [`**Fluconazole** and other CYP2C9 inhibitors — ${CHECK}`],
    renal: "Check BNF/SPC in severe renal impairment.",
    monitoring: LIPID_MONITORING, source: "NICE NG238; BNF fluvastatin" }),
  drug({ id: "ezetimibe", name: "Ezetimibe", drugClass: "Cholesterol absorption inhibitor", bnfUrl: "https://bnf.nice.org.uk/drugs/ezetimibe/", strengths: [10],
    primary: "**10 mg** once daily alone if statins unsuitable (TA385)", secondary: "**10 mg** once daily added to maximum tolerated statin (TA385)",
    interactions: [`**Ciclosporin** — ${CHECK}`, `**Fibrates** — ${CHECK}`],
    renal: "Usually no dose change — check BNF/SPC.",
    monitoring: "Full lipid profile at 2–3 months after adding it.", source: "NICE TA385; BNF ezetimibe" }),
  drug({ id: "bempedoic-acid", name: "Bempedoic acid", drugClass: "ACL inhibitor", bnfUrl: "https://bnf.nice.org.uk/drugs/bempedoic-acid/", strengths: [180],
    primary: "**180 mg** once daily **with ezetimibe** (combination tablet available) when statins are not tolerated (TA694)", secondary: "As primary — **180 mg** with ezetimibe if statin-intolerant and ezetimibe alone is not enough (TA694)",
    interactions: [`**Simvastatin** (dose limit applies) — ${CHECK}`, `Raises **uric acid** (gout) and tendon rupture warning — ${CHECK}`, "**Pregnancy** — contraindicated; check BNF/SPC"],
    renal: "Limited data in severe renal impairment — check BNF/SPC.",
    monitoring: "Full lipid profile at 2–3 months; uric acid if gout history.", source: "NICE TA694; BNF bempedoic acid" }),
];

export const lipidDrugMap = Object.fromEntries(lipidDrugList.map((d) => [d.id, d])) as Record<LipidDrugId, LipidDrug>;
export const getLipidDrug = (id: LipidDrugId) => lipidDrugMap[id];
/** "Atorvastatin 20 mg" — generic name with units. */
export const doseLabel = (id: LipidDrugId, mg: number) => `${getLipidDrug(id).name} ${mg} mg`;

// ---- Statin intensity (summarised from the NICE NG238 statin intensity table; our own layout) ----

export interface IntensityBand {
  id: Intensity;
  label: string;
  /** Approximate LDL-cholesterol reduction band. */
  reduction: string;
  doses: { drug: LipidDrugId; mg: number[]; note?: string }[];
}

export const intensityBands: IntensityBand[] = [
  { id: "low", label: "Low intensity", reduction: "20–30% LDL-C reduction", doses: [{ drug: "simvastatin", mg: [10] }, { drug: "pravastatin", mg: [10, 20, 40] }, { drug: "fluvastatin", mg: [20, 40] }] },
  { id: "medium", label: "Medium intensity", reduction: "31–40% LDL-C reduction", doses: [{ drug: "atorvastatin", mg: [10] }, { drug: "rosuvastatin", mg: [5] }, { drug: "simvastatin", mg: [20, 40] }, { drug: "fluvastatin", mg: [80] }] },
  { id: "high", label: "High intensity", reduction: "Above 40% LDL-C reduction", doses: [{ drug: "atorvastatin", mg: [20, 40, 80] }, { drug: "rosuvastatin", mg: [10, 20, 40] }, { drug: "simvastatin", mg: [80], note: "Not recommended: myopathy risk" }] },
];

export const intensitySource = { label: "NICE NG238 statin intensity", url: "https://www.nice.org.uk/guidance/ng238", checked: LIPID_DRUGS_CHECKED, verification: NOT_REFETCHED };

/** Dose range text for a band row: "20–80 mg" or "10 mg". */
export const mgRange = (mg: number[]) => (mg.length === 1 ? `${mg[0]} mg` : `${mg[0]}–${mg[mg.length - 1]} mg`);

/** The NG238 intensity of a statin dose; undefined for non-statins or doses outside the table. */
export function intensityOf(id: LipidDrugId, mg: number): Intensity | undefined {
  return intensityBands.find((b) => b.doses.some((d) => d.drug === id && d.mg.includes(mg)))?.id;
}

// ---- Official visuals & references (link only) ----

export interface LipidReference { id: string; label: string; publisher: string; url: string; note: string; checked: string; verification: string; governance: Governance }
/**
 * Links only (no copied content), so the owner approved showing them to learners on the released Gem.
 * Each destination still needs a click-through check at the next review (not re-fetched in this build).
 */
const linkGovernance = (source: string): Governance => ({ source, checked: LIPID_DRUGS_CHECKED, reviewedBy: "Link only — approved for learners by the owner, 2026-11-28", reviewDue: "2027-05-28", status: "approved" });
const ref = (x: Omit<LipidReference, "checked" | "verification" | "governance">): LipidReference => ({ ...x, checked: LIPID_DRUGS_CHECKED, verification: NOT_REFETCHED, governance: linkGovernance(`${x.publisher}: ${x.label}`) });

export const lipidReferences = {
  nhseSummary: ref({ id: "nhse-summary", label: "Summary of national guidance for lipid management", publisher: "NHS England (NICE-hosted PDF)", url: "https://www.nice.org.uk/guidance/cg71/resources/nhs-england-summary-of-national-guidance-for-lipid-management-pdf-11376055918789", note: "The one-page national lipid pathway" }),
  aacPathway: ref({ id: "aac-pathway", label: "Lipid management pathway (AAC, v7)", publisher: "NHS England AAC", url: "https://www.england.nhs.uk/aac/wp-content/uploads/sites/50/2020/04/lipid-management-pathway-v7.pdf", note: "AAC-hosted copy of the pathway visual" }),
  statinIntolerance: ref({ id: "statin-intolerance", label: "Statin intolerance pathway", publisher: "NHS England AAC", url: "https://www.england.nhs.uk/aac/publication/statin-intolerance-pathway/", note: "Muscle symptoms, CK and rechallenge" }),
  statinIntolerancePdf: ref({ id: "statin-intolerance-pdf", label: "Statin intolerance pathway (PDF)", publisher: "NHS England (NICE-hosted PDF)", url: "https://www.nice.org.uk/guidance/cg71/resources/nhs-england-statin-intolerance-pathway-pdf-11452236582085", note: "NICE-hosted copy" }),
  optimisation: ref({ id: "lipid-optimisation", label: "Lipid optimisation pathway: secondary prevention", publisher: "NHS England", url: "https://www.england.nhs.uk/long-read/lipid-optimisation-pathway-secondary-prevention-in-primary-care-and-the-community/", note: "Secondary prevention in primary care and the community" }),
  ng238: ref({ id: "ng238", label: "NICE NG238: CVD risk assessment and lipid modification", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng238", note: "Primary UK guideline, including statin intensity" }),
  cg71: ref({ id: "cg71", label: "NICE CG71: Familial hypercholesterolaemia", publisher: "NICE", url: "https://www.nice.org.uk/guidance/cg71", note: "FH identification and referral" }),
  bnf: ref({ id: "bnf", label: "BNF drug monographs", publisher: "BNF (NICE)", url: "https://bnf.nice.org.uk/drugs/", note: "Doses, cautions and interactions" }),
} as const;

/** The "Official visuals & references" strip, in reading order. */
export const officialVisuals: LipidReference[] = [lipidReferences.nhseSummary, lipidReferences.statinIntolerance, lipidReferences.optimisation, lipidReferences.ng238, lipidReferences.bnf];

// ---- Gem "Drugs & doses" card: BNF-linked dose chips (gated by LIPID_DOSES_RELEASE) ----

export const gemDoses: { drug: LipidDrugId; mg: number; label?: string; when: string }[] = [
  { drug: "atorvastatin", mg: 20, when: "**Primary prevention** (QRISK3 ≥10%) and **CKD**" },
  { drug: "atorvastatin", mg: 80, when: "**Secondary prevention**" },
  { drug: "ezetimibe", mg: 10, when: "**Add-on** to maximum tolerated statin (TA385)" },
  { drug: "bempedoic-acid", mg: 180, label: "Bempedoic acid 180 mg + ezetimibe 10 mg", when: "**Statin-intolerant**: combination tablet (TA694)" },
];

// ---- Lipids dose practice: choose intensity → drug → dose (tappable chips, deterministic answers) ----

/** The dose practice inside the Lipids topic carries the same release switch as the dose content. */
export const dosePractice = { title: "Dose practice", governance: lipidDosesGovernance("NICE NG238 (statin intensity, primary and secondary prevention, CKD); BNF") };

export interface DoseScenario {
  id: string;
  title: string;
  /** Short vignette with units. */
  vignette: string;
  answer: { drug: LipidDrugId; mg: number };
  why: string;
  source: string;
}

// Scenario 1 reuses the Lipids case 2 prescribing rule (atorvastatin 20 mg) rather than restating it.
const startingStatin = lipidRxFor("lipids-starting-statin")!.accepted[0]!;

export const doseScenarios: DoseScenario[] = [
  { id: "primary-qrisk14", title: "Primary prevention", vignette: "Fictional patient, 58 years. **QRISK3 14%**, eGFR 82 mL/min/1.73 m², no interacting medicines. Wants to start a statin.",
    answer: { drug: startingStatin.drug as LipidDrugId, mg: startingStatin.mg! }, why: "QRISK3 ≥10%: offer **atorvastatin 20 mg** (high intensity) for primary prevention.", source: "NICE NG238 (primary prevention)" },
  { id: "secondary-post-mi", title: "Secondary prevention after MI", vignette: "Fictional patient, 63 years, **6 weeks after a myocardial infarction**. eGFR 75 mL/min/1.73 m², no interacting medicines.",
    answer: { drug: "atorvastatin", mg: 80 }, why: "Established CVD: offer **atorvastatin 80 mg**, lower only for interactions, side-effect risk or preference.", source: "NICE NG238 (secondary prevention)" },
  { id: "ckd-egfr40", title: "CKD, primary prevention", vignette: "Fictional patient, 67 years. **CKD with eGFR 40 mL/min/1.73 m²**, no CVD, no interacting medicines.",
    answer: { drug: "atorvastatin", mg: 20 }, why: "In CKD offer **atorvastatin 20 mg** first; QRISK3 is not used to decide. Increase only if non-HDL falls <40% and eGFR ≥30.", source: "NICE NG238 (CKD)" },
];

export const scenarioDrugs: LipidDrugId[] = ["atorvastatin", "rosuvastatin", "simvastatin", "pravastatin"];
export const intensityChoices: Intensity[] = ["low", "medium", "high"];

export interface DoseAnswer { intensity?: Intensity; drug?: LipidDrugId; mg?: number }
export interface DoseScore { correct: boolean; steps: { intensity: boolean; drug: boolean; dose: boolean }; feedback: string; why: string; source: string; bnfUrl: string }

/** Deterministic marking: same answer, same verdict. Feedback explains the first step that is wrong. */
export function scoreDoseChoice(scenarioId: string, a: DoseAnswer): DoseScore {
  const s = doseScenarios.find((x) => x.id === scenarioId);
  if (!s) throw new Error(`Unknown dose scenario: ${scenarioId}`);
  const target = intensityOf(s.answer.drug, s.answer.mg)!;
  const steps = { intensity: a.intensity === target, drug: a.drug === s.answer.drug, dose: a.drug === s.answer.drug && a.mg === s.answer.mg };
  const correct = steps.intensity && steps.drug && steps.dose;
  const picked = a.drug && a.mg !== undefined ? doseLabel(a.drug, a.mg) : "That choice";
  const pickedIntensity = a.drug && a.mg !== undefined ? intensityOf(a.drug, a.mg) : undefined;
  let feedback: string;
  if (correct) feedback = `Correct: **${doseLabel(s.answer.drug, s.answer.mg)}** once daily.`;
  else if (a.drug === "simvastatin" && a.mg === 80) feedback = "**Simvastatin 80 mg** is not recommended because of the risk of myopathy.";
  else if (!steps.intensity) feedback = `This patient needs a **${target}-intensity** statin, not ${a.intensity ?? "no"} intensity.`;
  else if (!steps.drug) feedback = `${picked}${pickedIntensity ? ` is ${pickedIntensity} intensity` : ""}, but **atorvastatin** is the NICE first choice here.`;
  else if (a.mg! > s.answer.mg) feedback = `**${doseLabel(s.answer.drug, s.answer.mg)}** is the starting dose here; ${a.mg} mg is more than needed to start.`;
  else feedback = `${picked} is too low: start at **${doseLabel(s.answer.drug, s.answer.mg)}**.`;
  return { correct, steps, feedback, why: s.why, source: s.source, bnfUrl: getLipidDrug(s.answer.drug).bnfUrl };
}
