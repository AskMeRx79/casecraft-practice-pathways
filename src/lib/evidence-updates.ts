// Evidence updates (DRAFT until each item is approved by a clinician).
// A weekly pull adds items here from PubMed, MHRA Drug Safety Update and NICE. The procedure is in
// docs/evidence-updates.md. Each item is our own short summary plus a link: never the source's own text.
// The items are bundled with the site, so the list reads offline; only the link out needs a connection.

export type EvidenceKind = "Trial" | "Meta-analysis" | "Safety alert" | "Guideline update" | "Review";
export interface EvidenceUpdate {
  id: string;
  /** The week this item was pulled into the library (YYYY-MM-DD). */
  added: string;
  kind: EvidenceKind;
  title: string;
  /** Journal, or the body that issued it. */
  source: string;
  /** When the source published it (YYYY-MM). */
  published: string;
  url: string;
  pmid?: string;
  /** What it found, in our words. */
  summary: string;
  /** What it means at the consultation, in our words. */
  practice: string;
  /** Case ids this may affect. A clinician decides whether the case changes. */
  cases: string[];
  /** Monograph or catalogue medicine ids this relates to. */
  drugs: string[];
  status: "draft" | "approved";
}

export const evidenceUpdates: EvidenceUpdate[] = [
  {
    id: "mhra-acei-angioedema-2026", added: "2026-12-02", kind: "Safety alert",
    title: "ACE inhibitors: delayed angioedema, and bradykinin- versus histamine-mediated swelling",
    source: "MHRA Drug Safety Update", published: "2026-06",
    url: "https://www.gov.uk/drug-safety-update/ace-inhibitors-be-aware-of-the-distinction-between-bradykinin-and-histamine-mediated-angioedema-as-treatment-strategies-differ-significantly",
    summary: "Angioedema with an ACE inhibitor can start after weeks or years of use. The bradykinin-mediated form may not respond to standard anaphylaxis treatment, including adrenaline.",
    practice: "Tell patients that swelling of the face, lips, tongue or throat needs urgent help at any point in treatment. If angioedema is suspected, stop the ACE inhibitor and do not restart it.",
    cases: ["intermediate", "step-two", "ace-renal", "first-prescription"], drugs: ["ramipril", "lisinopril", "enalapril", "perindopril"], status: "draft",
  },
  {
    id: "bedmed-2025", added: "2026-12-02", kind: "Trial",
    title: "BedMed: bedtime versus morning antihypertensives in primary care",
    source: "JAMA", published: "2025-06", url: "https://doi.org/10.1001/jama.2025.4390", pmid: "40354045",
    summary: "In 3,357 adults followed for a median of 4.6 years, taking blood pressure medicines at bedtime did not reduce cardiovascular events or death compared with the morning. Falls, fractures and glaucoma did not differ.",
    practice: "The time of day does not change the benefit. Agree the time the patient is most likely to keep to.",
    cases: ["first-prescription", "step-two", "amlodipine-oedema"], drugs: [], status: "draft",
  },
  {
    id: "time-2022", added: "2026-12-02", kind: "Trial",
    title: "TIME: evening versus morning dosing of usual antihypertensives in the UK",
    source: "Lancet", published: "2022-10", url: "https://doi.org/10.1016/S0140-6736(22)01786-X", pmid: "36240838",
    summary: "In 21,104 UK adults followed for a median of 5.2 years, evening dosing gave the same rate of heart attack, stroke and vascular death as morning dosing. No safety concerns were found.",
    practice: "A UK trial that agrees with BedMed: patients can take their tablets at the time that suits them.",
    cases: ["first-prescription", "step-two"], drugs: [], status: "draft",
  },
  {
    id: "lercanidipine-oedema-2009", added: "2026-12-02", kind: "Meta-analysis",
    title: "Lercanidipine versus other dihydropyridines: ankle swelling and withdrawals",
    source: "Clinical Therapeutics", published: "2009-08", url: "https://doi.org/10.1016/j.clinthera.2009.08.010", pmid: "19808126",
    summary: "Across eight randomised trials, lercanidipine caused less ankle swelling than amlodipine, felodipine or nifedipine (relative risk 0.44) with similar blood pressure lowering. It did not differ from lacidipine or manidipine.",
    practice: "A reasonable switch when amlodipine causes ankle swelling and a calcium channel blocker still suits the patient. NICE NG136 advises a thiazide-like diuretic in this situation; check your formulary.",
    cases: ["amlodipine-oedema", "complex"], drugs: ["lercanidipine", "amlodipine"], status: "draft",
  },
  {
    id: "ckd-phenotypes-2026", added: "2026-12-02", kind: "Meta-analysis",
    title: "Masked, white-coat and night-time hypertension in chronic kidney disease",
    source: "Journal of Hypertension", published: "2026-12", url: "https://doi.org/10.1097/HJH.0000000000004441", pmid: "42853207",
    summary: "In adults with CKD not on dialysis, about a quarter had masked hypertension and over half had raised night-time pressure. Home and ambulatory monitoring detected masked and white-coat hypertension equally well.",
    practice: "In CKD, a normal clinic reading does not rule out uncontrolled blood pressure. Use home or ambulatory readings before deciding treatment is adequate.",
    cases: ["resistant-ckd", "albuminuric-ckd", "context-albuminuria"], drugs: [], status: "draft",
  },
  {
    id: "resistant-single-step-2026", added: "2026-12-02", kind: "Meta-analysis",
    title: "Resistant hypertension: one added treatment controls only a third of patients",
    source: "Hypertension", published: "2026-08", url: "https://doi.org/10.1161/HYPERTENSIONAHA.126.26756", pmid: "42299672",
    summary: "Across 68 studies of true resistant hypertension, adding a single medicine or renal denervation lowered 24-hour systolic pressure by about 11 mmHg, but only about 35% of patients reached control.",
    practice: "Set expectations: a fourth medicine helps, but many patients still need further steps and specialist input. Confirm adherence and out-of-office readings first.",
    cases: ["complex", "resistant-ckd"], drugs: ["spironolactone"], status: "draft",
  },
];

/** Newest pull first, then newest publication. */
export const sortedUpdates = (list: EvidenceUpdate[] = evidenceUpdates) => [...list].sort((a, b) => b.added.localeCompare(a.added) || b.published.localeCompare(a.published));
/** Drafts are for the educator view; learners see approved items only. */
export const visibleUpdates = (educatorView: boolean) => sortedUpdates().filter((u) => educatorView || u.status === "approved");
export const updatesForDrug = (drugId: string, educatorView: boolean) => visibleUpdates(educatorView).filter((u) => u.drugs.includes(drugId));
export const updatesForCase = (caseId: string, educatorView: boolean) => visibleUpdates(educatorView).filter((u) => u.cases.includes(caseId));
