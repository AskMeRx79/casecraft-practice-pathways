// Quick Gems: one-page visual crib sheets. Educational summary only; clinical review pending.
// New topics are data-only additions: append a Gem with boxes and it renders in the shared A4 layout.
import type { Governance, TopicId } from "./topics";
import { draftGovernance, releasedGovernance } from "./topics";
import { doseLabel, gemDoses, getLipidDrug, intensityBands, lipidDosesGovernance, mgRange, officialVisuals, type Intensity } from "./lipid-drugs";
import { lifestyleDetail, lifestyleLinks, lifestylePoints, lifestyleSourceLine, lipidLifestyleGovernance } from "./lipid-lifestyle";
export type GemStage = { label: string; clinic: string; home: string; tone: "ok" | "gold" | "warn" | "alert" };
/** Purposeful colour: do = treatment/action (green), check = monitoring/checks (amber), refer = red flags/referral (red). */
export type GemTone = "do" | "check" | "refer";
export type GemBox = {
  title: string;
  icon: "ask" | "measure" | "classify" | "alert" | "tests" | "target" | "pill" | "lifestyle";
  alert?: boolean;
  /** Colour role; boxes without one are neutral (assessment). `alert` boxes are always "refer". */
  tone?: GemTone;
  /** List bullets shown before "Show detail" (default 3). Refer boxes always show every bullet. */
  visible?: number;
  /** Extra bullets ("Why & exceptions") kept in the collapsed detail region. */
  detail?: string[];
  kind: "ask" | "list" | "stageTable" | "whoDrug" | "targetTable" | "drugs";
  note?: string;
  ask?: { heading: string; items: string[] }[];
  items?: string[];
  stageCols?: [string, string, string];
  stageLabel?: string;
  stages?: GemStage[];
  whoDrug?: { who: string; drug: string }[];
  targetCols?: [string, string, string];
  targets?: { who: string; clinic: string; home: string }[];
  /** "drugs" boxes: drug + dose chips that open the BNF page, each with when to use it. */
  drugs?: { label: string; href: string; when: string }[];
  /** A small reference table kept in the collapsed detail region (e.g. the statin intensity guide). */
  table?: GemTable;
  /** Label for the detail toggle when the detail is mainly the table (default "Show detail" / "Why & exceptions"). */
  detailLabel?: string;
  /** External links (e.g. patient resources) kept in the collapsed detail region; links only. */
  links?: { label: string; url: string }[];
  /** Per-section source line (used by topics that cite each section). Shown in the detail region. */
  source?: string;
  /**
   * Content-level release gate for one card of a Gem learners can already see: with draft governance the
   * card renders only in the educator view, with the draft badge (see partVisible in topics.ts).
   */
  governance?: Governance;
};
export type GemTable = { label: string; cols: string[]; rows: { cells: string[]; dot?: "primary" | "warning" | "success" }[] };
export type GemReference = { id: string; label: string; publisher: string; note: string; url: string };
export type Gem = {
  id: string; title: string; subtitle: string; minutes: number; reviewed: string;
  boxes: GemBox[];
  sources: { label: string; url: string }[];
  /** Topic the Gem belongs to; draft topics are shown only in the educator view. Hypertension when absent. */
  topic?: TopicId;
  governance?: Governance;
  /** "Official visuals & references" strip under the cards: links only, shown to everyone who sees the Gem. */
  references?: GemReference[];
};

const intensityDot: Record<Intensity, "primary" | "warning" | "success"> = { low: "primary", medium: "warning", high: "success" };

/** The Lipids Gem "Drugs & doses" card, built from the shared lipid drug data (src/lib/lipid-drugs.ts). */
const lipidDrugsDosesBox: GemBox = {
  title: "Drugs & doses", icon: "pill", kind: "drugs", tone: "do",
  drugs: gemDoses.map((d) => ({ label: d.label ?? doseLabel(d.drug, d.mg), href: getLipidDrug(d.drug).bnfUrl, when: d.when })),
  detailLabel: "Statin intensity guide",
  table: { label: "Statin intensity guide", cols: ["Intensity", "LDL-C fall", "Statin and dose"], rows: intensityBands.map((b) => ({
    dot: intensityDot[b.id],
    cells: [b.label.replace(" intensity", ""), b.reduction.replace(" LDL-C reduction", ""), b.doses.map((d) => `${getLipidDrug(d.drug).name} ${mgRange(d.mg)}${d.note ? " (not recommended)" : ""}`).join("; ")],
  })) },
  source: "Based on NICE NG238 (statin intensity), TA385, TA694 and the BNF; confirm doses in the BNF/SPC · checked 28 Nov 2026",
  // Gated by LIPID_DOSES_RELEASE in src/lib/lipid-drugs.ts: draft until the doses are clinically verified.
  governance: lipidDosesGovernance("NICE NG238 statin intensity; NICE TA385, TA694; BNF atorvastatin, ezetimibe, bempedoic acid"),
};

/** The Lipids Gem "Lifestyle" card, built from the shared lifestyle data (src/lib/lipid-lifestyle.ts). */
const lipidLifestyleBox: GemBox = {
  title: "Lifestyle", icon: "lifestyle", kind: "list", tone: "do", visible: 4,
  items: lifestylePoints.map((p) => p.gem),
  detail: lifestyleDetail,
  links: lifestyleLinks,
  source: lifestyleSourceLine,
  // Gated by LIPID_LIFESTYLE_RELEASE in src/lib/lipid-lifestyle.ts: draft until clinically verified.
  governance: lipidLifestyleGovernance(),
};

export const gems: Gem[] = [
  {
    id: "hypertension-assessment",
    title: "Hypertension assessment",
    subtitle: "One-page crib sheet for the consultation room",
    minutes: 2,
    reviewed: "Based on NICE NG136 (updated 2023)",
    boxes: [
      { title: "Ask", icon: "ask", kind: "ask", ask: [
        { heading: "Symptoms", items: ["Headache, visual change", "Chest pain, breathlessness", "Dizziness on standing"] },
        { heading: "Medicines & lifestyle", items: ["**NSAIDs**, decongestants, steroids, combined pill", "Alcohol, smoking, salt, caffeine", "Activity and weight"] },
        { heading: "Context", items: ["Diabetes, CKD, CVD, heart failure", "**Pregnancy** or planning", "Family history; self-reported family origin"] },
      ] },
      { title: "Measure", icon: "measure", kind: "list", note: "Clinic **≥140/90** → confirm with **ABPM** (or HBPM if ABPM unsuitable).", items: ["Seated, arm supported, **correct cuff**", "Both arms first time: if difference **>15 mmHg**, repeat and use the **higher arm**", "If second reading differs a lot, take a third; record the **lower of the last two**", "**Postural BP** if dizzy, diabetic or aged 80+"] },
      { title: "Classify", icon: "classify", kind: "stageTable", stageLabel: "Blood pressure stages", stageCols: ["Stage", "Clinic", "ABPM/HBPM avg"], stages: [
        { label: "Normal", clinic: "<140/90", home: "<135/85", tone: "ok" },
        { label: "Stage 1", clinic: "140/90–159/99", home: "135/85–149/94", tone: "gold" },
        { label: "Stage 2", clinic: "160/100–179/119", home: "≥150/95", tone: "warn" },
        { label: "Severe", clinic: "≥180 systolic or ≥120 diastolic", home: "—", tone: "alert" },
      ] },
      { title: "Same-day specialist referral", icon: "alert", kind: "list", alert: true, tone: "refer", items: ["**≥180/120** with **retinal haemorrhage** or **papilloedema**", "New **confusion**, **chest pain**, signs of **heart failure** or **acute kidney injury**", "Suspected **phaeochromocytoma**"] },
      { title: "Check for organ damage", icon: "tests", kind: "list", tone: "check", items: ["**Urine ACR** + dipstick for **haematuria**", "**U&E, eGFR**", "**HbA1c** and **lipids** (QRISK)", "**Fundoscopy**", "**12-lead ECG**"] },
      { title: "When to treat", icon: "target", kind: "list", tone: "do", items: ["**Stage 2**: offer treatment at **any age**", "**Stage 1** and **under 80**: if target organ damage, CVD, renal disease, diabetes or **QRISK ≥10%**", "Always: **lifestyle advice**"] },
      { title: "First step (without contraindications)", icon: "pill", kind: "whoDrug", tone: "do", note: "Family origin is self-reported. **Confirm doses with BNF.**", whoDrug: [
        { who: "T2DM (any age/origin)", drug: "**ACEi or ARB** (ARB preferred if Black African/African-Caribbean origin)" },
        { who: "No T2DM, under 55, not Black African/African-Caribbean", drug: "**ACEi or ARB**" },
        { who: "No T2DM, 55+ or Black African/African-Caribbean origin", drug: "**CCB**" },
        { who: "CKD with ACR >30, heart failure, pregnancy", drug: "**Different pathway** — check specific guidance" },
      ] },
      { title: "Targets", icon: "target", kind: "targetTable", tone: "check", targetCols: ["Age", "Clinic", "ABPM/HBPM"], targets: [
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
    reviewed: "Based on NICE NG28 and NG19",
    boxes: [
      { title: "Ask", icon: "ask", kind: "ask", ask: [
        { heading: "Symptoms", items: ["Thirst, passing urine often", "Tiredness, blurred vision, weight loss", "Recurrent infections or slow healing", "**Hypoglycaemia** episodes if on insulin/sulfonylurea"] },
        { heading: "Medicines & lifestyle", items: ["Current glucose-lowering medicines and adherence", "**Steroids** or **antipsychotics**", "Activity, weight, smoking, alcohol", "**Driving** if at risk of hypoglycaemia"] },
        { heading: "Context", items: ["CVD, heart failure, CKD", "Pregnancy or planning", "Foot and eye screening status", "Self-monitoring and sick-day knowledge"] },
      ] },
      { title: "Measure", icon: "measure", kind: "list", note: "HbA1c reflects the last 2–3 months; it can **mislead** with anaemia, haemoglobin variants or recent transfusion.", items: ["**HbA1c**", "**Weight**, BMI and waist", "**Blood pressure**", "**Feet**: look, feel pulses, test sensation"] },
      { title: "Diagnose", icon: "classify", kind: "stageTable", stageLabel: "Diagnostic levels", stageCols: ["Test", "Diagnostic level", "No symptoms?"], stages: [
        { label: "HbA1c", clinic: "≥48 mmol/mol (6.5%)", home: "Repeat to confirm", tone: "warn" },
        { label: "Fasting glucose", clinic: "≥7.0 mmol/L", home: "Repeat to confirm", tone: "warn" },
        { label: "Random glucose", clinic: "≥11.1 mmol/L with symptoms", home: "Confirm with another test", tone: "warn" },
        { label: "Below these", clinic: "Not diagnostic", home: "Consider non-diabetic hyperglycaemia", tone: "ok" },
      ] },
      { title: "Act the same day", icon: "alert", kind: "list", alert: true, tone: "refer", items: ["Suspected **DKA or HHS**: vomiting, dehydration, drowsiness, ketones — **same-day hospital**", "New **foot ulcer**, infection or suspected **Charcot** — **urgent foot protection team referral**", "Symptomatic **severe hyperglycaemia** — do not wait for the annual review"] },
      { title: "Checks at diagnosis and review", icon: "tests", kind: "list", tone: "check", items: ["**Urine ACR** and **eGFR**", "**Lipids** (QRISK)", "**Foot check**: skin, pulses, sensation, deformity", "**Retinal screening** referral (at diagnosis, then recall)", "**Blood pressure**"] },
      { title: "When to start or step up", icon: "target", kind: "list", tone: "do", items: ["Offer **metformin** at diagnosis alongside lifestyle change", "Review **HbA1c** response and **step up** if above the individualised target", "Consider an **SGLT2 inhibitor** early with **CVD, heart failure or CKD**", "Always: **structured education**, diet, activity, smoking cessation"] },
      { title: "First step (without contraindications)", icon: "pill", kind: "whoDrug", tone: "do", note: "**Confirm doses, renal thresholds and interactions** with the BNF before prescribing.", whoDrug: [
        { who: "Most adults", drug: "Standard-release **metformin**, titrated gradually" },
        { who: "CVD, heart failure or CKD", drug: "Add an **SGLT2 inhibitor** alongside metformin" },
        { who: "eGFR below 30", drug: "Metformin **not recommended** — seek specialist advice" },
        { who: "Pregnancy or planning", drug: "Different pathway (NICE NG3) — **refer promptly**" },
      ] },
      { title: "HbA1c targets", icon: "target", kind: "targetTable", tone: "check", targetCols: ["Situation", "Target", "Note"], targets: [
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
  {
    id: "lipids-on-one-screen",
    title: "Lipids on one screen",
    subtitle: "Assess, treat, check and escalate — lipid management crib sheet",
    minutes: 2,
    reviewed: "Based on NICE NG238, CG71 and TA385/TA694/TA733 · checked 28 Nov 2026",
    topic: "lipids",
    governance: releasedGovernance("NICE NG238 (2023); NICE CG71; NICE TA385, TA694, TA733; NHS England AAC lipid summary", "2026-11-28"),
    boxes: [
      { title: "Assess", icon: "ask", kind: "list", items: ["Lipid profile with **non-HDL**; **no fasting**", "**QRISK3** — not in **T1DM, CKD, FH, age ≥85**", "**Secondary causes**: HbA1c, ALT, eGFR, ACR, alcohol; TSH if symptomatic"], source: "Based on NICE NG238 (risk assessment) · checked 28 Nov 2026" },
      { title: "Primary prevention", icon: "target", kind: "list", tone: "do", items: ["**QRISK3 ≥10%** → offer **atorvastatin 20 mg**", "**Below 10%** → **lifestyle first**", "Share **absolute risk**; decide together"],
        detail: ["A statin can still be offered below 10% if, after discussing risks and benefits, the person wants one, or if QRISK3 may underestimate their risk (NICE NG238 1.6)."], source: "Based on NICE NG238 (primary prevention) · checked 28 Nov 2026" },
      lipidLifestyleBox,
      { title: "Secondary prevention", icon: "pill", kind: "list", tone: "do", visible: 4, items: ["**Atorvastatin 80 mg**", "**Lower dose** with interactions, side-effect risk or preference", "**CKD**: atorvastatin **20 mg** first", "Targets: **LDL ≤2.0** or **non-HDL ≤2.6 mmol/L**"], source: "Based on NICE NG238 and NHS England AAC lipid summary · checked 28 Nov 2026" },
      { title: "Check at 2–3 months", icon: "tests", kind: "list", tone: "check", items: ["**Non-HDL fall >40%**", "**ALT** within **3 months** and at **12 months**", "Not achieved: check **adherence** and timing first"], source: "Based on NICE NG238 (monitoring) · checked 28 Nov 2026" },
      { title: "Next steps", icon: "classify", kind: "list", tone: "do", items: ["**Adherence**, then statin dose", "Add **ezetimibe** (TA385)", "Statin-intolerant: **bempedoic acid + ezetimibe** (TA694)", "After CVD, **LDL ≥2.6**: **inclisiran** (TA733) or specialist"], source: "Based on NICE TA385, TA694, TA733 · checked 28 Nov 2026" },
      { title: "Red flags", icon: "alert", kind: "list", alert: true, tone: "refer", items: ["**FH?** **TC >7.5** + family premature CHD", "**Refer**: **TC >9.0** or **non-HDL >7.5**", "**TG >20** (not alcohol/glycaemia): **urgent referral**", "**TG 10–20**: repeat fasting; check causes"], source: "Based on NICE NG238 and CG71 · checked 28 Nov 2026" },
      lipidDrugsDosesBox,
    ],
    references: officialVisuals.map(({ id, label, publisher, note, url }) => ({ id, label, publisher, note, url })),
    sources: [
      { label: "NICE NG238", url: "https://www.nice.org.uk/guidance/ng238" },
      { label: "NICE CG71 (FH)", url: "https://www.nice.org.uk/guidance/cg71" },
      { label: "NICE TA385", url: "https://www.nice.org.uk/guidance/ta385" },
      { label: "NICE TA694", url: "https://www.nice.org.uk/guidance/ta694" },
      { label: "NICE TA733", url: "https://www.nice.org.uk/guidance/ta733" },
    ],
  },
];
export const getGem = (id: string) => gems.find((g) => g.id === id);

// ---- Shared renderer rules ("skim first, tap for detail") ----

/** A box's colour role: its tone, "refer" for alert boxes, otherwise neutral. */
export const boxTone = (b: GemBox): GemTone | "neutral" => b.tone ?? (b.alert ? "refer" : "neutral");

export const toneLegend: { tone: GemTone | "neutral"; label: string }[] = [
  { tone: "neutral", label: "Assess" }, { tone: "do", label: "Do" }, { tone: "check", label: "Check" }, { tone: "refer", label: "Refer / red flag" },
];

/** Step-strip label derived from the box title (parenthetical qualifiers dropped). */
export const stepLabel = (b: GemBox) => b.title.replace(/\s*\([^)]*\)\s*/g, " ").trim();

const DEFAULT_VISIBLE = 3;
const ASK_VISIBLE = 2;

/** Bullets shown by default and those kept for the detail region. Refer boxes never hide a bullet. */
export function splitItems(b: GemBox): { shown: string[]; more: string[] } {
  const items = b.items ?? [];
  const n = boxTone(b) === "refer" ? items.length : (b.visible ?? DEFAULT_VISIBLE);
  return { shown: items.slice(0, n), more: items.slice(n) };
}

/** Ask columns: the first two prompts per heading by default, the rest in the detail region. */
export function splitAsk(b: GemBox) {
  return (b.ask ?? []).map((a) => ({ heading: a.heading, shown: a.items.slice(0, ASK_VISIBLE), more: a.items.slice(ASK_VISIBLE) }));
}

/** True when the box has anything for its collapsed "Show detail" region. */
export function hasDetail(b: GemBox) {
  return splitItems(b).more.length > 0 || splitAsk(b).some((a) => a.more.length > 0) || (b.detail?.length ?? 0) > 0 || Boolean(b.table) || Boolean(b.source) || (b.links?.length ?? 0) > 0;
}
