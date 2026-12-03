// Guideline library (DRAFT until clinically approved). One entry per guideline, grouped by condition, holding
// the recommendations the platform's cases rely on: our own short summaries with the NICE number, never the
// guideline text. Cases, coach answers and resource cards cite these entries, so a change to a guideline is
// made here once. The weekly evidence pull compares each `lastUpdated` with the NICE page and flags any change.
// NICE content is reused under the NICE UK Open Content Licence with acknowledgement; Clinical Knowledge
// Summaries (CKS) are licensed separately: we link to them (UK only) but never copy their content.
import type { ReleaseSwitch } from "./topics";

/** RELEASE SWITCH: while draft, the library shows in the educator view only. */
export const GUIDELINES_RELEASE = { status: "draft" } as ReleaseSwitch;

export interface GuidelineRec {
  /** The guideline's own recommendation number, e.g. "1.4.32". */
  id: string;
  topic: string;
  /** Our summary, in plain words. Check the guideline before acting on it. */
  summary: string;
  /** The year NICE gives the recommendation, as shown on the guideline. */
  year: string;
}
export interface Guideline {
  id: string; code: string; title: string; publisher: "NICE"; url: string;
  conditions: string[];
  published: string; lastUpdated: string;
  /** When we last compared this entry with the live guideline. */
  checked: string;
  /** What changed most recently, where it matters for practice. */
  latestChange?: string;
  /** The matching NICE Clinical Knowledge Summary: a link only, as CKS content is licensed separately (UK only). */
  cks?: { title: string; url: string };
  recommendations: GuidelineRec[];
}

const r = (id: string, topic: string, summary: string, year: string): GuidelineRec => ({ id, topic, summary, year });

export const guidelines: Guideline[] = [
  {
    id: "ng136", code: "NG136", title: "Hypertension in adults: diagnosis and management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng136",
    conditions: ["Hypertension"], published: "2019-08-28", lastUpdated: "2026-02-26", checked: "2026-12-03",
    cks: { title: "Hypertension", url: "https://cks.nice.org.uk/topics/hypertension/" },
    latestChange: "February 2026: new recommendation 1.2.11 on healthy-living advice for raised blood pressure without a diagnosis of hypertension.",
    recommendations: [
      r("1.1.4", "Measuring", "Measure seated and relaxed, with the arm supported and a cuff that fits the arm.", "2011, amended 2019"),
      r("1.1.5", "Postural hypotension", "With falls or postural dizziness, measure lying (or seated), then again after at least one minute standing.", "2004, amended 2023"),
      r("1.2.3", "Diagnosis", "Clinic blood pressure from 140/90 up to 180/120: offer ambulatory monitoring to confirm hypertension.", "2019"),
      r("1.2.4", "Diagnosis", "If ambulatory monitoring is unsuitable or not tolerated, offer home monitoring instead.", "2019"),
      r("1.2.11", "Raised blood pressure", "Raised blood pressure without a diagnosis of hypertension: offer healthy-living advice.", "2026"),
      r("1.3.2", "Risk", "Estimate cardiovascular risk using NICE's cardiovascular disease guideline, with clinic blood pressure in the calculation.", "2008"),
      r("1.4.9", "Starting treatment", "Stage 2 at any age: offer a medicine as well as lifestyle advice; use judgement in frailty or multimorbidity.", "2019"),
      r("1.4.10", "Starting treatment", "Stage 1 under 80 with organ damage, cardiovascular or kidney disease, diabetes or a 10-year risk of 10% or more: discuss a medicine plus lifestyle advice.", "2019"),
      r("1.4.14", "Under 40", "Under 40 with hypertension: consider specialist assessment for secondary causes and long-term benefit and harm.", "2019"),
      r("1.4.20", "Targets", "Under 80: aim for a clinic blood pressure below 140/90.", "2019, amended 2022"),
      r("1.4.30", "Family origin", "Black African or African-Caribbean family origin: consider an ARB in preference to an ACE inhibitor.", "2019"),
      r("1.4.32", "Step 1", "ACE inhibitor or ARB first with type 2 diabetes (any age or family origin), or under 55 without diabetes and not of Black African or African-Caribbean family origin.", "2019"),
      r("1.4.35", "Step 1", "Calcium channel blocker first at 55 or over without type 2 diabetes, or with Black African or African-Caribbean family origin without type 2 diabetes.", "2019"),
      r("1.4.36", "Side effects", "If a calcium channel blocker is not tolerated, for example because of oedema, offer a thiazide-like diuretic.", "2019"),
      r("1.4.47", "Resistant hypertension", "Before going further: confirm with ambulatory or home readings, check for postural hypotension, and discuss adherence.", "2019"),
      r("1.5.2", "Same-day referral", "180/120 or more with retinal haemorrhage, papilloedema or life-threatening symptoms: refer for same-day specialist assessment.", "2019"),
    ],
  },
  {
    id: "ng28", code: "NG28", title: "Type 2 diabetes in adults: management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng28",
    conditions: ["Type 2 diabetes"], published: "2015-12-02", lastUpdated: "2026-02-18", checked: "2026-12-03",
    cks: { title: "Diabetes – type 2", url: "https://cks.nice.org.uk/topics/diabetes-type-2/" },
    latestChange: "February 2026: first-line treatment is now modified-release metformin plus an SGLT-2 inhibitor for most adults.",
    recommendations: [
      r("1.1.1", "Individual care", "Tailor care to the person: preferences, other conditions, the burden of many medicines, and likely benefit.", "2015, amended 2026"),
      r("1.13.1", "First medicines", "Type 2 diabetes with no relevant other condition: offer modified-release metformin and an SGLT-2 inhibitor.", "2026"),
      r("1.13.2", "First medicines", "If metformin is contraindicated or not tolerated: an SGLT-2 inhibitor on its own.", "2026"),
      r("1.14.1", "Heart failure", "With heart failure: offer modified-release metformin and an SGLT-2 inhibitor.", "2026"),
      r("1.20.2", "Starting medicines", "Start one at a time: metformin first, then the SGLT-2 inhibitor as soon as metformin is at the highest tolerated dose.", "2022, amended 2026"),
      r("1.21.1", "Ketoacidosis", "Before an SGLT-2 inhibitor, check ketoacidosis risk: previous episode, current illness, dehydration, or a very low-carbohydrate diet.", "2022, updated 2026"),
      r("1.21.3", "Ketoacidosis", "Advise that a very low-carbohydrate or ketogenic diet raises ketoacidosis risk; talk to a clinician first, as the SGLT-2 inhibitor may need pausing.", "2022"),
    ],
  },
  {
    id: "ph38", code: "PH38", title: "Type 2 diabetes: prevention in people at high risk", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ph38",
    conditions: ["Type 2 diabetes"], published: "2012-07-12", lastUpdated: "2017-09-15", checked: "2026-12-03",
    cks: { title: "Diabetes – type 2", url: "https://cks.nice.org.uk/topics/diabetes-type-2/" },
    recommendations: [
      r("1.5.7", "Confirming diabetes", "HbA1c 48 mmol/mol or more (or fasting glucose 7.0 or more) without symptoms: carry out a second test before diagnosing.", "2012, amended 2017"),
      r("1.6.5", "High risk", "HbA1c 42 to 47 mmol/mol: offer a blood test at least yearly, and a weight check.", "2012"),
    ],
  },
  {
    id: "ng49", code: "NG49", title: "Metabolic dysfunction-associated steatotic liver disease (MASLD): assessment and management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng49",
    conditions: ["Liver disease"], published: "2016-07-06", lastUpdated: "2026-07-31", checked: "2026-12-03",
    cks: { title: "Non-alcoholic fatty liver disease (NAFLD)", url: "https://cks.nice.org.uk/topics/non-alcoholic-fatty-liver-disease-nafld/" },
    latestChange: "July 2026: renamed from non-alcoholic fatty liver disease (NAFLD) to MASLD.",
    recommendations: [
      r("1.1.1", "Who is at risk", "MASLD is more common with type 2 diabetes or metabolic syndrome.", "2016"),
      r("1.1.2", "Alcohol", "Take an alcohol history to rule out alcohol-related liver disease.", "2016"),
      r("1.1.3", "Testing", "Do not use routine liver blood tests to rule out MASLD.", "2016"),
      r("1.3.2", "Fibrosis", "Consider the enhanced liver fibrosis (ELF) test to look for advanced fibrosis.", "2016"),
      r("1.3.4", "Fibrosis", "An ELF score of 10.51 or above with MASLD: diagnose advanced liver fibrosis.", "2016"),
      r("1.3.5", "Referral", "Refer people with advanced liver fibrosis to a liver specialist.", "2016"),
      r("1.3.7", "Retesting", "ELF below 10.51: retest adults every 3 years.", "2016"),
      r("1.6.1", "Lifestyle", "Offer advice on activity and diet to people with MASLD and overweight or obesity.", "2016, amended 2026"),
      r("1.7.1", "Statins", "People with MASLD who take statins should keep taking them.", "2016"),
      r("1.7.2", "Statins", "Only consider stopping a statin if liver enzymes double within 3 months of starting it.", "2016"),
    ],
  },
  {
    id: "ng203", code: "NG203", title: "Chronic kidney disease: assessment and management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng203",
    conditions: ["Chronic kidney disease", "Hypertension"], published: "2021-08-25", lastUpdated: "2021-11-24", checked: "2026-12-03",
    cks: { title: "Chronic kidney disease", url: "https://cks.nice.org.uk/topics/chronic-kidney-disease/" },
    recommendations: [
      r("1.3.3", "Progression", "Accelerated progression: a sustained fall in GFR of 25% or more with a change of category within 12 months, or 15 or more a year.", "2014"),
      r("1.6.1", "Targets", "CKD with ACR under 70 mg/mmol: aim for a clinic blood pressure below 140/90.", "2021"),
      r("1.6.2", "Targets", "CKD with ACR 70 mg/mmol or more: aim for a clinic blood pressure below 130/80.", "2021"),
      r("1.6.4", "Medicines", "CKD with hypertension and ACR over 30 mg/mmol: offer an ACE inhibitor or ARB, titrated to the highest tolerated licensed dose.", "2021"),
    ],
  },
  {
    id: "ng133", code: "NG133", title: "Hypertension in pregnancy: diagnosis and management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng133",
    conditions: ["Hypertension", "Pregnancy"], published: "2019-06-25", lastUpdated: "2023-04-17", checked: "2026-12-03",
    cks: { title: "Hypertension in pregnancy", url: "https://cks.nice.org.uk/topics/hypertension-in-pregnancy/" },
    recommendations: [
      r("1.1.1", "Pre-eclampsia", "Advise seeing a clinician at once with severe headache, visual problems, pain below the ribs, vomiting or sudden swelling.", "2010, amended 2019"),
      r("1.1.3", "Aspirin", "More than one moderate risk factor for pre-eclampsia: aspirin 75 to 150 mg daily from 12 weeks until birth.", "2010, amended 2019"),
      r("1.3.2", "Planning pregnancy", "On an ACE inhibitor or ARB: explain the risk of birth defects and discuss alternatives before pregnancy.", "2010, amended 2019"),
      r("1.3.3", "Pregnancy", "Stop an ACE inhibitor or ARB if she becomes pregnant, ideally within 2 working days, and offer an alternative.", "2010"),
      r("1.3.10", "Treatment", "Chronic hypertension in pregnancy: consider labetalol; nifedipine if not suitable; methyldopa if neither is.", "2019"),
    ],
  },
  {
    id: "ng148", code: "NG148", title: "Acute kidney injury: prevention, detection and management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng148",
    conditions: ["Acute kidney injury", "Chronic kidney disease"], published: "2019-12-18", lastUpdated: "2024-10-16", checked: "2026-12-03",
    cks: { title: "Acute kidney injury", url: "https://cks.nice.org.uk/topics/acute-kidney-injury/" },
    recommendations: [
      r("1.2.14", "Sick days", "Consider pausing ACE inhibitors and ARBs during diarrhoea, vomiting or sepsis until the person is stable.", "2013"),
      r("1.4.1", "Cause", "Identify and record the cause of acute kidney injury.", "2013"),
      r("1.4.2", "Urine", "Dipstick the urine for blood, protein, leucocytes, nitrites and glucose as soon as AKI is suspected.", "2013"),
      r("1.5.15", "Referral", "Discuss with a nephrologist within 24 hours when the cause may need specialist treatment or other set criteria apply.", "2013"),
    ],
  },
  {
    id: "ng238", code: "NG238", title: "Cardiovascular disease: risk assessment and reduction, including lipid modification", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng238",
    conditions: ["Lipids and cardiovascular risk"], published: "2023-12-14", lastUpdated: "2023-12-14", checked: "2026-12-03",
    cks: { title: "CVD risk assessment and management", url: "https://cks.nice.org.uk/topics/cvd-risk-assessment-management/" },
    recommendations: [
      r("1.1.7", "Risk", "Use QRISK3 for the 10-year cardiovascular risk in people aged 25 to 84 without cardiovascular disease.", "2023"),
      r("1.1.9", "Risk", "Do not use a risk tool for people already at high risk, such as type 1 diabetes or CKD.", "2023"),
      r("1.4.3", "Secondary causes", "Exclude common secondary causes, such as alcohol, uncontrolled diabetes, hypothyroidism, liver disease and nephrotic syndrome, before specialist referral.", "2014"),
      r("1.5.1", "Shared decision", "Decide about a statin after an informed discussion of its risks and benefits.", "2023, amended December 2023"),
      r("1.5.5", "Before a statin", "Assess first: smoking, alcohol, blood pressure, BMI, full lipid profile, diabetes status, kidney function, transaminases; TSH only with thyroid symptoms.", "2023, amended December 2023"),
      r("1.5.7", "Before a statin", "Ask about unexplained muscle symptoms; if present, measure creatine kinase before starting.", "2023"),
      r("1.6.1", "Primary prevention", "Aim for a reduction in non-HDL cholesterol of more than 40%.", "2023"),
      r("1.6.7", "Primary prevention", "Offer atorvastatin 20 mg with a 10-year QRISK3 score of 10% or more.", "2023"),
      r("1.7.1", "Secondary prevention", "Aim for LDL cholesterol of 2.0 mmol/L or less, or non-HDL cholesterol of 2.6 mmol/L or less.", "2023"),
      r("1.7.2", "Secondary prevention", "Offer atorvastatin 80 mg to people with cardiovascular disease, whatever their cholesterol, unless an exception applies.", "2023, amended December 2023"),
      r("1.8.1", "CKD", "Offer atorvastatin 20 mg to people with CKD, for primary or secondary prevention.", "2023"),
      r("1.9.1", "Target not met", "If the target is not met: discuss adherence and timing, support lifestyle change, and consider a higher statin dose.", "2023, amended December 2023"),
      r("1.9.2", "Side effects", "With side effects on a high-intensity statin: consider a pause and retry, another statin, a lower dose or lower intensity.", "2014, amended 2023"),
      r("1.11.1", "Monitoring", "Check transaminases and a full lipid profile 2 to 3 months after starting or changing treatment.", "2023, amended December 2023"),
      r("1.11.4", "Muscle symptoms", "Muscle symptoms with creatine kinase below 5 times normal: the statin is an unlikely cause; look for others.", "2023"),
    ],
  },
  {
    id: "cg71", code: "CG71", title: "Familial hypercholesterolaemia: identification and management", publisher: "NICE", url: "https://www.nice.org.uk/guidance/cg71",
    conditions: ["Lipids and cardiovascular risk"], published: "2008-08-27", lastUpdated: "2019-10-04", checked: "2026-12-03",
    recommendations: [
      r("1.1.1", "Suspecting FH", "Suspect FH with total cholesterol above 7.5 mmol/L, or a personal or family history of coronary heart disease before 60.", "2008, amended 2019"),
      r("1.1.4", "Secondary causes", "Exclude secondary causes of high cholesterol before considering FH.", "2008"),
      r("1.1.5", "Diagnosis", "Use the Simon Broome or Dutch Lipid Clinic Network criteria to make a clinical diagnosis.", "2017"),
      r("1.1.6", "Referral", "Refer for DNA testing if Simon Broome possible or definite FH, or a Dutch score above 5.", "2017"),
      r("1.1.12", "Risk tools", "Do not use QRISK or Framingham-based tools: people with FH are already at high risk.", "2008, amended 2017"),
      r("1.2.1", "Cascade testing", "Offer DNA cascade testing to first-, second- and, where possible, third-degree relatives.", "2017"),
    ],
  },
  {
    id: "cg138", code: "CG138", title: "Patient experience in adult NHS services", publisher: "NICE", url: "https://www.nice.org.uk/guidance/cg138",
    conditions: ["Consultation skills"], published: "2012-02-24", lastUpdated: "2021-06-17", checked: "2026-12-03",
    latestChange: "June 2021: recommendations on shared decision making were replaced by NICE NG197.",
    recommendations: [
      r("1.1.1", "Knowing the patient", "Understand the patient as an individual: how the condition affects them, and how their circumstances affect the condition and treatment.", "2012"),
      r("1.1.4", "Beliefs and concerns", "Listen to and address the patient's health beliefs, concerns and preferences; they affect whether and how they engage with treatment.", "2012"),
      r("1.2.4", "Fears", "Listen to and discuss any fears or concerns in a non-judgemental and sensitive way.", "2012"),
      r("1.3.4", "Preferences", "Hold discussions so the patient can express their needs and preferences, and allow enough time that it does not feel rushed.", "2012"),
    ],
  },
  {
    id: "ng197", code: "NG197", title: "Shared decision making", publisher: "NICE", url: "https://www.nice.org.uk/guidance/ng197",
    conditions: ["Consultation skills"], published: "2021-06-17", lastUpdated: "2021-06-17", checked: "2026-12-03",
    recommendations: [
      r("1.2.7", "Agenda", "Agree an agenda at the start of each discussion, to prioritise together what to cover.", "2021"),
      r("1.2.9", "What matters", "Discuss tests and treatments so the person thinks about what matters to them and says what they need.", "2021"),
      r("1.2.11", "Information", "Give information in small chunks and check understanding, for example with teach-back.", "2021"),
      r("1.2.15", "Closing", "At the end, state clearly what has been decided, what happens next and when.", "2021"),
      r("1.4.1", "Risks and benefits", "Discuss risks, benefits and consequences in the context of the person's life and what matters to them.", "2021"),
    ],
  },
];

export const guidelineById = (id: string) => guidelines.find((g) => g.id === id);
/** A link card for a guideline, used by cases and resource cards. */
export const guidelineLink = (id: string) => { const g = guidelineById(id)!; return { title: `${g.title} (${g.code})`, source: g.publisher, url: g.url }; };
/** "NICE NG28 1.13.1 · First medicines" — a short citation for coach answers and options. */
export const cite = (id: string, rec: string) => { const g = guidelineById(id)!; const x = g.recommendations.find((y) => y.id === rec)!; return `${g.publisher} ${g.code} ${x.id} · ${x.topic.toLowerCase()}`; };
/** A link to one recommendation, for coach answers: the guideline title with the number. */
export const recLink = (id: string, rec: string) => { const g = guidelineById(id)!; g.recommendations.find((y) => y.id === rec)!; return { title: `${g.title} (${g.code}) ${rec}`, source: g.publisher, url: g.url }; };
/** Every condition with its guidelines, in alphabetical order. */
export const guidelinesByCondition = () => [...new Set(guidelines.flatMap((g) => g.conditions))].sort().map((condition) => ({ condition, items: guidelines.filter((g) => g.conditions.includes(condition)) }));
