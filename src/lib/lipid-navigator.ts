// Lipids "Help me decide" pathway navigator (DRAFT — pending clinical review): the lipid pathway as one question
// at a time. Pure data on the shared engine (src/lib/navigator.ts); the shared renderer only walks this tree.
// Wording is summarised in our own words from NICE NG238 and the NHS England lipid summary, which are linked,
// not copied. Registered with its release switch in src/lib/navigators.ts.
import { doseLabel, getLipidDrug, lipidReferences, type LipidDrugId, type LipidReference } from "./lipid-drugs";
import { lipidLifestyleLine } from "./lipid-lifestyle";
import { treeHelpers, type NavDrugChip, type NavQuestion, type NavRecommendation as BaseRecommendation, type NavTree } from "./navigator";

export type StageId = "assess" | "prevention" | "dose" | "check" | "target" | "escalate";
export type { NavQuestion };

export const stages: { id: StageId; label: string; /** Question a learner can start from directly (e.g. a 3-month review). */ entry?: string }[] = [
  { id: "assess", label: "Assess", entry: "q-cvd" },
  { id: "prevention", label: "Primary or secondary prevention" },
  { id: "dose", label: "Choose statin & dose" },
  { id: "check", label: "Check at 3 months", entry: "q-check" },
  { id: "target", label: "Not at target", entry: "q-adherence" },
  { id: "escalate", label: "Escalate", entry: "q-escalate" },
];

/** A lipid recommendation: the shared shape plus the statin/ezetimibe dose its BNF chip is built from. */
export interface NavRecommendation extends BaseRecommendation {
  dose?: { drug: LipidDrugId; mg: number; label?: string };
  sources: LipidReference[];
}
export type NavNode = NavQuestion | NavRecommendation;
type LipidRec = Omit<NavRecommendation, "drugs">;

const { ng238, nhseSummary, statinIntolerance, optimisation } = lipidReferences;
const toCheck = { label: "Next: check at 3 months", to: "q-check" };
const CHECK_3M = "**Full lipid profile** (non-HDL, mmol/L) and **ALT** at **2–3 months**; ALT again at **12 months**.";

const lifestyle = lipidLifestyleLine();

const rawNodes: (NavQuestion | LipidRec)[] = [
  { kind: "question", id: "q-cvd", stage: "assess", prompt: "Established cardiovascular disease?", help: "Previous MI, angina, stroke or TIA, or peripheral arterial disease.",
    answers: [{ id: "yes", label: "Yes", next: "q-secondary" }, { id: "no", label: "No", next: "q-qrisk" }] },
  { kind: "question", id: "q-qrisk", stage: "prevention", prompt: "What is the QRISK3 10-year risk?", help: "QRISK3 is not valid in type 1 diabetes, CKD (eGFR <60 mL/min/1.73 m² or ACR >3 mg/mmol), FH or age ≥85 years.",
    answers: [{ id: "ge10", label: "10% or more", next: "r-primary" }, { id: "lt10", label: "Below 10%", next: "r-lifestyle" }, { id: "invalid", label: "Not valid", hint: "T1DM, CKD, FH, age ≥85", next: "q-invalid" }] },
  { kind: "question", id: "q-invalid", stage: "prevention", prompt: "Why can QRISK3 not be used?",
    answers: [{ id: "t1dm", label: "Type 1 diabetes", next: "r-t1dm" }, { id: "ckd", label: "CKD", hint: "eGFR <60 mL/min/1.73 m² or ACR >3 mg/mmol", next: "r-ckd" }, { id: "fh", label: "Suspected FH", hint: "e.g. TC >7.5 mmol/L + family history", next: "r-fh" }, { id: "age85", label: "Age 85 years or over", next: "r-age85" }] },
  { kind: "question", id: "q-secondary", stage: "prevention", prompt: "Anything that changes the starting dose?",
    answers: [{ id: "none", label: "None of these", next: "r-secondary" }, { id: "ckd", label: "CKD", hint: "eGFR <60 mL/min/1.73 m² or ACR >3 mg/mmol", next: "r-ckd" }, { id: "lower", label: "Interacting medicines or high side-effect risk", next: "r-secondary-lower" }] },

  { kind: "recommendation", id: "r-primary", stage: "dose", action: "Offer **atorvastatin 20 mg** once daily after a shared decision.", dose: { drug: "atorvastatin", mg: 20 }, check: CHECK_3M, lifestyle,
    why: ["QRISK3 ≥10% is the NICE threshold to offer a statin for primary prevention.", "Discuss absolute risk, lifestyle and preferences first."], sources: [ng238, nhseSummary], next: toCheck },
  { kind: "recommendation", id: "r-lifestyle", stage: "dose", action: "**Lifestyle first**; a statin is still an option if the person wants one.", check: "Reassess **QRISK3** at least every **5 years**, or sooner if risk factors change.", lifestyle,
    why: ["Below 10%, NICE recommends lifestyle advice first.", "A statin can still be offered if, after discussing benefits and risks, the person wants one, or if QRISK3 may underestimate risk."], sources: [ng238] },
  { kind: "recommendation", id: "r-t1dm", stage: "dose", action: "Offer **atorvastatin 20 mg** if aged over 40, diabetes for over 10 years, nephropathy or other CVD risk factors.", dose: { drug: "atorvastatin", mg: 20 }, check: CHECK_3M,
    why: ["QRISK3 is not validated in type 1 diabetes.", "Exact eligibility wording pending clinical review against NICE NG238."], sources: [ng238], next: toCheck },
  { kind: "recommendation", id: "r-ckd", stage: "dose", action: "Offer **atorvastatin 20 mg** once daily.", dose: { drug: "atorvastatin", mg: 20 }, check: `${CHECK_3M} Check **eGFR** before increasing.`,
    why: ["In CKD start at 20 mg for primary or secondary prevention.", "Increase if non-HDL falls <40% and eGFR ≥30 mL/min/1.73 m²; agree higher doses with a renal specialist if eGFR <30."], sources: [ng238], next: toCheck },
  { kind: "recommendation", id: "r-fh", stage: "dose", action: "**Refer** to a specialist lipid / FH service; start a **high-intensity statin**.", dose: { drug: "atorvastatin", mg: 80, label: "Atorvastatin 20–80 mg" }, check: "Specialist diagnosis, **cascade testing** of relatives, lipids at **2–3 months**.",
    why: ["Refer if TC >9.0 mmol/L or non-HDL >7.5 mmol/L, or TC >7.5 mmol/L with a family history of premature CHD.", "QRISK3 underestimates risk in FH (NICE CG71)."], sources: [lipidReferences.cg71, ng238] },
  { kind: "recommendation", id: "r-age85", stage: "dose", action: "**Consider atorvastatin 20 mg**, weighing frailty, other conditions and preferences.", dose: { drug: "atorvastatin", mg: 20 }, check: CHECK_3M,
    why: ["QRISK3 is not validated at age 85 years or over.", "Benefit is mainly fewer non-fatal heart attacks; wording pending clinical review."], sources: [ng238], next: toCheck },
  { kind: "recommendation", id: "r-secondary", stage: "dose", action: "Offer **atorvastatin 80 mg** once daily.", dose: { drug: "atorvastatin", mg: 80 }, check: `${CHECK_3M} Target **LDL-C ≤2.0 mmol/L** or **non-HDL ≤2.6 mmol/L**.`,
    why: ["High-intensity statin for everyone with established CVD.", "National targets come from the NHS England lipid summary."], sources: [ng238, nhseSummary, optimisation], next: toCheck },
  { kind: "recommendation", id: "r-secondary-lower", stage: "dose", action: "Use a **lower atorvastatin dose** (e.g. 20 mg) and check interactions first.", dose: { drug: "atorvastatin", mg: 20 }, check: `${CHECK_3M} Titrate up if tolerated.`,
    why: ["NICE allows a lower dose with interactions, high side-effect risk or patient preference.", "Check the BNF/SPC and an interaction checker for each co-medicine."], sources: [ng238, nhseSummary], next: toCheck },

  { kind: "question", id: "q-check", stage: "check", prompt: "Non-HDL cholesterol fall at 2–3 months?", help: "Compare with baseline non-HDL (mmol/L).",
    answers: [{ id: "gt40", label: "More than 40%", next: "r-on-target" }, { id: "le40", label: "40% or less", next: "q-adherence" }] },
  { kind: "recommendation", id: "r-on-target", stage: "check", action: "**Continue**; review annually.", check: "**ALT** at **12 months**, then an annual medicines and lipid review.",
    why: ["A non-HDL fall >40% is the NICE response goal.", "In secondary prevention also check the NHS England targets (LDL-C ≤2.0, non-HDL ≤2.6 mmol/L)."], sources: [ng238, nhseSummary] },
  { kind: "question", id: "q-adherence", stage: "target", prompt: "Taking it every day, as prescribed?", help: "Ask about missed doses, timing and side effects before changing treatment.",
    answers: [{ id: "no", label: "No", next: "r-adherence" }, { id: "muscle", label: "Stopped for muscle symptoms", next: "r-intolerance" }, { id: "yes", label: "Yes", next: "q-escalate" }] },
  { kind: "recommendation", id: "r-adherence", stage: "target", action: "**Support adherence** before changing the drug or dose.", check: "Repeat lipids **2–3 months** after the agreed change.",
    why: ["Missed doses are the commonest reason for a poor response.", "Explore beliefs, side effects and practical barriers."], sources: [ng238] },
  { kind: "recommendation", id: "r-intolerance", stage: "target", action: "Follow the **statin intolerance pathway**: assess symptoms, check **CK**, then rechallenge or switch.", check: "**CK** if muscle symptoms; review after **2–4 weeks** off the statin (pathway dependent).",
    why: ["Many symptoms are not caused by the statin; a rechallenge or lower dose often works.", "CK thresholds and timings: follow the NHS England pathway."], sources: [statinIntolerance, ng238] },
  { kind: "question", id: "q-escalate", stage: "escalate", prompt: "On the maximum tolerated statin dose?",
    answers: [{ id: "no", label: "No", next: "r-titrate" }, { id: "yes", label: "Yes", next: "r-ezetimibe" }] },
  { kind: "recommendation", id: "r-titrate", stage: "escalate", action: "**Increase the statin dose** (e.g. atorvastatin up to 80 mg) if tolerated.", dose: { drug: "atorvastatin", mg: 80, label: "Atorvastatin up to 80 mg" }, check: "Lipids and ALT **2–3 months** after the change.",
    why: ["Optimise statin intensity before adding another drug.", "In CKD, agree doses above 20 mg with a renal specialist if eGFR <30 mL/min/1.73 m²."], sources: [ng238, nhseSummary] },
  { kind: "recommendation", id: "r-ezetimibe", stage: "escalate", action: "Add **ezetimibe 10 mg** once daily.", dose: { drug: "ezetimibe", mg: 10 }, check: "Lipids at **2–3 months**. Still above target after CVD: consider **inclisiran** (TA733) or specialist advice.",
    why: ["Next step when maximum tolerated statin is not enough (NICE TA385).", "Statin-intolerant: bempedoic acid with ezetimibe (TA694)."], sources: [ng238, nhseSummary, optimisation] },
];

/** The BNF chip for a lipid dose (same text and id as the dose chips elsewhere in Lipids). */
const chipFor = (d: NonNullable<NavRecommendation["dose"]>): NavDrugChip => ({ id: d.drug, text: d.label ?? doseLabel(d.drug, d.mg), href: getLipidDrug(d.drug).bnfUrl });

export const navNodes: NavNode[] = rawNodes.map((n) => (n.kind === "recommendation" && n.dose ? { ...n, drugs: [chipFor(n.dose)] } : n) as NavNode);

export const START = "q-cvd";

export const lipidTree: NavTree = {
  id: "lipids", start: START, stages, nodes: navNodes,
  mapHint: "Already on a statin? Tap “Check at 3 months”.",
  officialVisuals: [
    { label: "NHS England lipid management summary", url: lipidReferences.nhseSummary.url },
    { label: "AAC pathway (v7)", url: lipidReferences.aacPathway.url },
    { label: "Statin intolerance pathway", url: lipidReferences.statinIntolerance.url },
  ],
};

const helpers = treeHelpers(lipidTree);
export const navNodeMap = helpers.map as Record<string, NavNode>;
export const getNode = (id: string) => navNodeMap[id];
/** Walk the tree from a start node through a list of answer ids; returns the visited node ids. */
export const walk = (answers: string[], start = START): string[] => helpers.walk(answers, start);
/** Where tapping a map stage goes (see jumpInTree in src/lib/navigator.ts). */
export const jumpTo = (history: string[], stage: StageId): string[] | undefined => helpers.jumpTo(history, stage);
