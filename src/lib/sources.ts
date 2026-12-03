// The sources a coach answer, decision or take-away can cite. One entry per document; a citation adds
// recommendation numbers to it. NICE numbers were checked on nice.org.uk on 3 December 2026. BNF, CKS, SPS and
// other links outside nice.org.uk could not be opened from the build environment and need checking from the UK.
export type Ref = { title: string; source: string; url: string };

const nice = (code: string, title: string) => ({ title: `${title} (${code})`, source: "NICE", url: `https://www.nice.org.uk/guidance/${code.toLowerCase()}` });
const bnf = (name: string, slug: string) => ({ title: `${name} (BNF)`, source: "BNF", url: `https://bnf.nice.org.uk/drugs/${slug}/` });
const cks = (name: string, slug: string) => ({ title: `${name} (CKS)`, source: "NICE CKS", url: `https://cks.nice.org.uk/topics/${slug}/` });

export const SOURCES: Record<string, Ref> = {
  NG136: nice("NG136", "Hypertension in adults: diagnosis and management"),
  NG133: nice("NG133", "Hypertension in pregnancy: diagnosis and management"),
  NG201: nice("NG201", "Antenatal care"),
  NG247: nice("NG247", "Maternal and child nutrition"),
  NG28: nice("NG28", "Type 2 diabetes in adults: management"),
  PH38: nice("PH38", "Type 2 diabetes: prevention in people at high risk"),
  NG49: nice("NG49", "MASLD: assessment and management"),
  NG203: nice("NG203", "Chronic kidney disease: assessment and management"),
  NG148: nice("NG148", "Acute kidney injury: prevention, detection and management"),
  NG238: nice("NG238", "Cardiovascular disease: risk assessment and reduction"),
  NG106: nice("NG106", "Chronic heart failure in adults"),
  NG158: nice("NG158", "Venous thromboembolic diseases"),
  NG202: nice("NG202", "Obstructive sleep apnoea in over 16s"),
  NG249: nice("NG249", "Falls: assessment and prevention"),
  NG56: nice("NG56", "Multimorbidity: clinical assessment and management"),
  NG5: nice("NG5", "Medicines optimisation"),
  CG76: nice("CG76", "Medicines adherence"),
  CG183: nice("CG183", "Drug allergy: diagnosis and management"),
  SC1: nice("SC1", "Managing medicines in care homes"),
  MPG1: nice("MPG1", "Developing and updating local formularies"),
  CG71: nice("CG71", "Familial hypercholesterolaemia"),
  TA385: nice("TA385", "Ezetimibe for treating primary heterozygous-familial and non-familial hypercholesterolaemia"),
  TA393: nice("TA393", "Alirocumab for treating primary hypercholesterolaemia and mixed dyslipidaemia"),
  TA394: nice("TA394", "Evolocumab for treating primary hypercholesterolaemia and mixed dyslipidaemia"),
  TA694: nice("TA694", "Bempedoic acid with ezetimibe for treating primary hypercholesterolaemia or mixed dyslipidaemia"),
  TA733: nice("TA733", "Inclisiran for treating primary hypercholesterolaemia or mixed dyslipidaemia"),
  NG197: nice("NG197", "Shared decision making"),
  CG138: nice("CG138", "Patient experience in adult NHS services"),
  CALGARY: { title: "The Calgary-Cambridge guides (Kurtz et al., Acad Med 2003;78:802–9)", source: "Kurtz, Silverman, Benson and Draper", url: "https://doi.org/10.1097/00001888-200308000-00011" },
  MAIN: { title: "Addressing patient beliefs and expectations in the consultation (Best Pract Res Clin Rheumatol 2010;24:219–25)", source: "Main, Buchbinder, Porcheret and Foster", url: "https://doi.org/10.1016/j.berh.2009.12.013" },
  LERC: { title: "Lercanidipine versus other dihydropyridines: tolerability meta-analysis (Clin Ther 2009;31:1652–63)", source: "PubMed", url: "https://doi.org/10.1016/j.clinthera.2009.08.010" },
  BSG: { title: "Guidelines on the management of abnormal liver blood tests (Gut 2018;67:6–19)", source: "British Society of Gastroenterology", url: "https://doi.org/10.1136/gutjnl-2017-314924" },
  "ENDO-PA": { title: "Primary aldosteronism: clinical practice guideline (J Clin Endocrinol Metab 2025;110:2453–95)", source: "Endocrine Society", url: "https://doi.org/10.1210/clinem/dgaf284" },
  "MHRA-ACE-PREG": { title: "ACE inhibitors and angiotensin II receptor antagonists: not for use in pregnancy", source: "MHRA Drug Safety Update", url: "https://www.gov.uk/drug-safety-update/ace-inhibitors-and-angiotensin-ii-receptor-antagonists-not-for-use-in-pregnancy" },
  "MHRA-SIMVA": { title: "Simvastatin: updated advice on drug interactions", source: "MHRA Drug Safety Update", url: "https://www.gov.uk/drug-safety-update/simvastatin-updated-advice-on-drug-interactions" },
  "NHSE-STATIN": { title: "Statin intolerance pathway", source: "NHS England Accelerated Access Collaborative", url: "https://www.england.nhs.uk/aac/publication/statin-intolerance-pathway/" },
  "DHSC-FLEX": { title: "Enabling pharmacist flexibilities when dispensing medicines: consultation response (November 2026)", source: "Department of Health and Social Care", url: "https://www.gov.uk/government/consultations/enabling-pharmacist-flexibilities-when-dispensing-medicines" },
  MCA: { title: "Mental Capacity Act 2005 Code of Practice", source: "Office of the Public Guardian", url: "https://www.gov.uk/government/publications/mental-capacity-act-code-of-practice" },
  "RPS-CF": { title: "A Competency Framework for all Prescribers", source: "Royal Pharmaceutical Society", url: "https://www.rpharms.com/resources/frameworks/prescribing-competency-framework/competency-framework" },
  GMC: { title: "Good practice in proposing, prescribing, providing and managing medicines and devices", source: "GMC", url: "https://www.gmc-uk.org/professional-standards/the-professional-standards/good-practice-in-proposing-prescribing-providing-and-managing-medicines-and-devices" },
  SSP: { title: "Serious Shortage Protocols (SSPs)", source: "NHS Business Services Authority", url: "https://www.nhsbsa.nhs.uk/pharmacies-gp-practices-and-appliance-contractors/serious-shortage-protocols-ssps" },
  "SPS-SWALLOW": { title: "Swallowing difficulties: choosing formulations of medicines", source: "Specialist Pharmacy Service", url: "https://www.sps.nhs.uk/home/guidance/swallowing-difficulties/" },
  "SPS-SUPPLY": { title: "Medicines Supply Tool", source: "Specialist Pharmacy Service", url: "https://www.sps.nhs.uk/home/tools/medicines-supply-tool/" },
  SBL: { title: "Saving Babies' Lives Care Bundle, version 3", source: "NHS England", url: "https://www.england.nhs.uk/publication/saving-babies-lives-version-three/" },
  "BNF:metformin": bnf("Metformin hydrochloride", "metformin-hydrochloride"),
  "BNF:ramipril": bnf("Ramipril", "ramipril"),
  "BNF:indapamide": bnf("Indapamide", "indapamide"),
  "BNF:amlodipine": bnf("Amlodipine", "amlodipine"),
  "BNF:losartan": bnf("Losartan potassium", "losartan-potassium"),
  "BNF:atorvastatin": bnf("Atorvastatin", "atorvastatin"),
  "BNF:simvastatin": bnf("Simvastatin", "simvastatin"),
  "BNF:ibuprofen": bnf("Ibuprofen", "ibuprofen"),
  "BNF:labetalol": bnf("Labetalol hydrochloride", "labetalol-hydrochloride"),
  "BNF:interactions": { title: "Interactions checker (BNF)", source: "BNF", url: "https://bnf.nice.org.uk/interactions/" },
  "BNF:hypertension": { title: "Hypertension treatment summary (BNF)", source: "BNF", url: "https://bnf.nice.org.uk/treatment-summaries/hypertension/" },
  "CKS:hypertension": cks("Hypertension", "hypertension"),
  "CKS:postural-hypotension": cks("Postural hypotension", "postural-hypotension"),
  "CKS:hyponatraemia": cks("Hyponatraemia", "hyponatraemia"),
  "CKS:nafld": cks("Non-alcoholic fatty liver disease", "non-alcoholic-fatty-liver-disease-nafld"),
  "CKS:pre-conception": cks("Pre-conception: advice and management", "pre-conception-advice-management"),
};

/** A citation: a source key, then any recommendation numbers ("terms" for the guideline's definitions). "NG136 1.4.32 1.4.30" cites both. */
export const ref = (citation: string): Ref => {
  const [key, ...recs] = citation.split(" ");
  const s = SOURCES[key];
  if (!s) throw new Error(`Unknown source ${key}`);
  return recs.length ? { ...s, title: `${s.title} ${recs.map((r) => (r === "terms" ? "terms used" : r)).join(", ")}` } : s;
};
export const refs = (citations: string[]): Ref[] => citations.map(ref);

/** A citation as one line of text, for decision feedback: "NICE NG136 1.4.35", "BNF: Ramipril". */
export const citeText = (citation: string): string => {
  const [key, ...recs] = citation.split(" ");
  const s = SOURCES[key];
  if (!s) throw new Error(`Unknown source ${key}`);
  const nums = recs.map((r) => (r === "terms" ? "terms used" : r)).join(", ");
  if (s.source === "NICE") return `NICE ${key}${nums ? ` ${nums}` : ""}`;
  const name = s.title.replace(/ \((BNF|CKS)\)$/, "").replace(/ \(.*\)$/, "");
  return `${s.source}: ${name}${nums ? ` ${nums}` : ""}`;
};
export const citeLine = (citations: string[]) => citations.map(citeText).join("; ");
