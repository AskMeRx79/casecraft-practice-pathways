// Flexylen medicine catalogue for the prescribing screen (released to learners 3 December 2026).
// The catalogue only supplies names and the products a prescriber could pick: formulations and strengths.
// It never suggests a dose. The learner chooses strength, dose, frequency, duration and quantity.
// It covers the oral medicines in the BNF hypertension chapter and NICE NG136/NG133 pathways.
// Strengths listed are common UK generic products; check the BNF/dm+d before relying on them.
import type { ReleaseSwitch } from "./topics";

/** RELEASE SWITCH. Released to learners on 3 December 2026; set back to draft to limit the prescribing page to the educator view. */
export const RX_PAGE_RELEASE = { status: "approved", on: "2026-12-03" } as ReleaseSwitch;
const pilotCases = ["complex", "foundation", "intermediate", "advanced", "first-prescription", "young-adult", "step-two", "ace-renal", "severe-bp", "pregnancy-planning", "frailty", "resistant-ckd", "amlodipine-oedema", "albuminuric-ckd", "supply-shortage", "pregnancy-26", "carehome-dysphagia", "context-black-48", "context-south-asian-48", "context-black-diabetes", "context-age-58", "context-albuminuria", "context-diabetes-liver"];
export const rxPageFor = (caseId: string, educatorView: boolean) => pilotCases.includes(caseId) && (RX_PAGE_RELEASE.status === "approved" || educatorView);

export interface CatalogueProduct { form: string; unit: string; strengths: string[] }
export interface CatalogueMedicine { id: string; name: string; drugClass: string; products: CatalogueProduct[]; note?: string }
const tabs = (...strengths: string[]): CatalogueProduct => ({ form: "Tablets", unit: "tablet", strengths });
const caps = (...strengths: string[]): CatalogueProduct => ({ form: "Capsules", unit: "capsule", strengths });
const mr = (...strengths: string[]): CatalogueProduct => ({ form: "Modified-release tablets", unit: "tablet", strengths });
const mrCaps = (...strengths: string[]): CatalogueProduct => ({ form: "Modified-release capsules", unit: "capsule", strengths });
/** Where the learner checks a product before prescribing. The catalogue is a curated list, not a live feed. */
export const catalogueSources = (name: string) => [
  { title: "BNF", url: `https://bnf.nice.org.uk/search/?q=${encodeURIComponent(name)}` },
  { title: "emc (product information)", url: `https://www.medicines.org.uk/emc/search?q=${encodeURIComponent(name)}` },
];

export const medicineCatalogue: CatalogueMedicine[] = [
  { id: "amiloride", name: "Amiloride", drugClass: "Potassium-sparing diuretic", products: [tabs("5 mg")] },
  { id: "amlodipine", name: "Amlodipine", drugClass: "Calcium channel blocker", products: [tabs("2.5 mg", "5 mg", "10 mg")] },
  { id: "atenolol", name: "Atenolol", drugClass: "Beta blocker", products: [tabs("25 mg", "50 mg", "100 mg")] },
  { id: "bendroflumethiazide", name: "Bendroflumethiazide", drugClass: "Thiazide diuretic", products: [tabs("2.5 mg", "5 mg")] },
  { id: "bisoprolol", name: "Bisoprolol", drugClass: "Beta blocker", products: [tabs("1.25 mg", "2.5 mg", "3.75 mg", "5 mg", "7.5 mg", "10 mg")] },
  { id: "candesartan", name: "Candesartan", drugClass: "Angiotensin receptor blocker", products: [tabs("2 mg", "4 mg", "8 mg", "16 mg", "32 mg")] },
  { id: "carvedilol", name: "Carvedilol", drugClass: "Beta blocker", products: [tabs("3.125 mg", "6.25 mg", "12.5 mg", "25 mg")] },
  { id: "chlortalidone", name: "Chlortalidone", drugClass: "Thiazide-like diuretic", products: [tabs("12.5 mg", "25 mg", "50 mg")] },
  { id: "diltiazem", name: "Diltiazem", drugClass: "Calcium channel blocker", products: [mrCaps("90 mg", "120 mg", "180 mg", "240 mg", "300 mg", "360 mg")], note: "Modified-release diltiazem is prescribed by brand." },
  { id: "doxazosin", name: "Doxazosin", drugClass: "Alpha blocker", products: [tabs("1 mg", "2 mg", "4 mg"), mr("4 mg", "8 mg")] },
  { id: "enalapril", name: "Enalapril", drugClass: "ACE inhibitor", products: [tabs("2.5 mg", "5 mg", "10 mg", "20 mg")] },
  { id: "eplerenone", name: "Eplerenone", drugClass: "Aldosterone antagonist", products: [tabs("25 mg", "50 mg")] },
  { id: "felodipine", name: "Felodipine", drugClass: "Calcium channel blocker", products: [mr("2.5 mg", "5 mg", "10 mg")] },
  { id: "furosemide", name: "Furosemide", drugClass: "Loop diuretic", products: [tabs("20 mg", "40 mg")] },
  { id: "hydralazine", name: "Hydralazine", drugClass: "Vasodilator", products: [tabs("25 mg", "50 mg")] },
  { id: "indapamide", name: "Indapamide", drugClass: "Thiazide-like diuretic", products: [tabs("2.5 mg"), mr("1.5 mg")] },
  { id: "irbesartan", name: "Irbesartan", drugClass: "Angiotensin receptor blocker", products: [tabs("75 mg", "150 mg", "300 mg")] },
  { id: "labetalol", name: "Labetalol", drugClass: "Beta blocker", products: [tabs("100 mg", "200 mg", "400 mg")] },
  { id: "lacidipine", name: "Lacidipine", drugClass: "Calcium channel blocker", products: [tabs("2 mg", "4 mg")] },
  { id: "lercanidipine", name: "Lercanidipine", drugClass: "Calcium channel blocker", products: [tabs("10 mg", "20 mg")] },
  { id: "lisinopril", name: "Lisinopril", drugClass: "ACE inhibitor", products: [tabs("2.5 mg", "5 mg", "10 mg", "20 mg")] },
  { id: "losartan", name: "Losartan", drugClass: "Angiotensin receptor blocker", products: [tabs("12.5 mg", "25 mg", "50 mg", "100 mg")] },
  { id: "methyldopa", name: "Methyldopa", drugClass: "Centrally acting antihypertensive", products: [tabs("125 mg", "250 mg", "500 mg")] },
  { id: "metoprolol", name: "Metoprolol", drugClass: "Beta blocker", products: [tabs("50 mg", "100 mg")] },
  { id: "moxonidine", name: "Moxonidine", drugClass: "Centrally acting antihypertensive", products: [tabs("200 microgram", "300 microgram", "400 microgram")] },
  { id: "nebivolol", name: "Nebivolol", drugClass: "Beta blocker", products: [tabs("2.5 mg", "5 mg", "10 mg")] },
  { id: "nifedipine", name: "Nifedipine", drugClass: "Calcium channel blocker", products: [mr("10 mg", "20 mg", "30 mg", "60 mg")], note: "Modified-release nifedipine is prescribed by brand." },
  { id: "olmesartan", name: "Olmesartan", drugClass: "Angiotensin receptor blocker", products: [tabs("10 mg", "20 mg", "40 mg")] },
  { id: "perindopril", name: "Perindopril erbumine", drugClass: "ACE inhibitor", products: [tabs("2 mg", "4 mg", "8 mg")] },
  { id: "propranolol", name: "Propranolol", drugClass: "Beta blocker", products: [tabs("10 mg", "40 mg", "80 mg")] },
  { id: "ramipril", name: "Ramipril", drugClass: "ACE inhibitor", products: [caps("1.25 mg", "2.5 mg", "5 mg", "10 mg"), tabs("1.25 mg", "2.5 mg", "5 mg", "10 mg")] },
  { id: "spironolactone", name: "Spironolactone", drugClass: "Aldosterone antagonist", products: [tabs("25 mg", "50 mg", "100 mg")] },
  { id: "telmisartan", name: "Telmisartan", drugClass: "Angiotensin receptor blocker", products: [tabs("20 mg", "40 mg", "80 mg")] },
  { id: "valsartan", name: "Valsartan", drugClass: "Angiotensin receptor blocker", products: [caps("40 mg", "80 mg", "160 mg"), tabs("40 mg", "80 mg", "160 mg", "320 mg")] },
  { id: "verapamil", name: "Verapamil", drugClass: "Calcium channel blocker", products: [tabs("40 mg", "80 mg", "120 mg", "160 mg"), mr("120 mg", "240 mg")] },
];
export const catalogueMedicine = (id: string) => medicineCatalogue.find((m) => m.id === id);

/**
 * Predictive search, ranked only by what was typed: names that start with the text first, then names that
 * contain it. Nothing about the case affects the order, so the list never hints at the answer.
 */
export function searchCatalogue(query: string, limit = 8): CatalogueMedicine[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const rank = (m: CatalogueMedicine) => { const n = m.name.toLowerCase(); return n.startsWith(q) ? 0 : n.includes(q) ? 1 : -1; };
  return medicineCatalogue.map((m) => ({ m, r: rank(m) })).filter((x) => x.r >= 0).sort((a, b) => a.r - b.r || a.m.name.localeCompare(b.m.name)).slice(0, limit).map((x) => x.m);
}

/** What the learner chose on the prescribing screen. Recorded with the attempt for supervision. */
export interface RxProduct { form: string; unit: string; strength: string; units: string; frequency: string; days: string; quantity: string; route?: string; /** Directions for the label, in the learner's words. Recorded, not marked. */ directions?: string }
export const emptyProduct = (): RxProduct => ({ form: "", unit: "", strength: "", units: "", frequency: "", days: "", quantity: "" });
export const doseUnits: [string, number][] = [["Half", 0.5], ["One", 1], ["Two", 2], ["Three", 3]];
export const frequencies: [string, number][] = [["Once daily", 1], ["Once daily in the morning", 1], ["Once daily at night", 1], ["Twice daily", 2], ["Three times daily", 3]];
export const durations = ["7", "14", "28", "56"];
export const routes = ["Oral", "Sublingual", "Topical", "Intravenous"];
export const productComplete = (p?: RxProduct) => Boolean(p && p.form && p.strength && p.units && p.frequency && p.days && p.route && Number(p.quantity) > 0);

/** Arithmetic only: does the quantity cover the chosen dose, frequency and duration? Not a clinical judgement. */
export function quantityCheck(p: RxProduct) {
  const perDose = doseUnits.find(([l]) => l === p.units)?.[1], perDay = frequencies.find(([l]) => l === p.frequency)?.[1];
  if (!perDose || !perDay || !Number(p.days)) return undefined;
  const needed = Math.ceil(perDose * perDay * Number(p.days));
  return { needed, given: Number(p.quantity), ok: Number(p.quantity) === needed };
}
export const describeProduct = (name: string, p: RxProduct) => `${name} ${p.form.toLowerCase()} ${p.strength} · ${p.units.toLowerCase()} ${p.unit}${p.units === "One" || p.units === "Half" ? "" : "s"} ${p.frequency.toLowerCase()} · ${p.days} days · ${p.quantity} ${p.unit}s`;
