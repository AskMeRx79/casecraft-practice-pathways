// Lipids quick questions (DRAFT — educator view only until the Lipids topic is live).
// Curated, fixed answers; never AI-generated. Each explanation is ≤40 words and names its source.
import type { AssessmentQuestion } from "./data";
import { draftGovernance, type Governance, type TopicId } from "./topics";
import { decisionSources } from "./item-sources";
import { citeLine, ref } from "./sources";

export interface TopicQuestion extends AssessmentQuestion { topic: TopicId; source: { label: string; url: string }; governance: Governance }

const NG238 = { label: "NICE NG238", url: "https://www.nice.org.uk/guidance/ng238" };
const BNF_SIMVA = { label: "BNF · Simvastatin", url: "https://bnf.nice.org.uk/drugs/simvastatin/" };
const BNF_ATORVA = { label: "BNF · Atorvastatin", url: "https://bnf.nice.org.uk/drugs/atorvastatin/" };
const q = (id: string, domain: string, stem: string, options: string[], correct: number, explanation: string, source: { label: string; url: string }): TopicQuestion =>
  ({ id, domain, stem, options, correct, explanation, topic: "lipids", source, governance: draftGovernance(source.label) });

const lipidQuestionsRaw: TopicQuestion[] = [
  q("lq1", "Thresholds", "A 55-year-old without CVD has QRISK3 12% after a lifestyle discussion. What does NICE offer?", ["Atorvastatin 80 mg", "Atorvastatin 20 mg", "Simvastatin 40 mg", "No statin until QRISK3 is 20%"], 1, "NICE NG238 offers atorvastatin 20 mg for primary prevention at QRISK3 10% or more, after lifestyle advice and a shared decision.", NG238),
  q("lq2", "Assessment", "In which group should you NOT use QRISK3 to decide on a statin?", ["Age 60 with hypertension", "Familial hypercholesterolaemia", "Smoker aged 45", "Type 2 diabetes"], 1, "Risk tools underestimate risk in FH, type 1 diabetes, CKD and age 85 or over; NICE treats these groups as already at increased risk.", NG238),
  q("lq3", "Monitoring", "When should lipids be rechecked after starting a statin?", ["After 2 weeks", "At 2–3 months", "At 12 months only", "Only if symptomatic"], 1, "Recheck a full lipid profile at about 2–3 months to judge response and adherence, then review at least annually.", NG238),
  q("lq4", "Monitoring", "What non-HDL cholesterol reduction shows an adequate statin response?", ["More than 10%", "More than 25%", "More than 40%", "More than 75%"], 2, "NICE uses a non-HDL reduction of more than 40% as the response check. If not achieved, discuss adherence, timing and lifestyle before increasing treatment.", NG238),
  q("lq5", "Safety", "ALT is twice the upper limit three months after starting atorvastatin, with no symptoms. What should you do?", ["Stop the statin", "Continue and recheck; do not stop for ALT under 3 times the upper limit", "Switch to simvastatin", "Double the dose"], 1, "NICE does not exclude people from a statin when transaminases are raised but below 3 times the upper limit. On treatment, recheck and look for other causes; the SPC advises reducing or stopping if a rise above 3 times persists.", NG238),
  q("lq6", "Safety", "A person on a statin has muscle pain and CK 6 times the upper limit. What next?", ["Continue unchanged", "Stop the statin and reassess", "Increase the dose", "Ignore it; CK is unreliable"], 1, "With symptoms and a CK above 5 times the upper limit, stop the statin and reassess (statin SPC); above 10 times, or rhabdomyolysis features, needs urgent review. Below 5 times, NICE says the statin is unlikely to be the cause.", NG238),
  q("lq7", "Interactions", "A patient on simvastatin 40 mg needs clarithromycin. What is safest?", ["Continue both", "Stop simvastatin for the course", "Halve the simvastatin", "Use a higher clarithromycin dose"], 1, "Clarithromycin is contraindicated with simvastatin because of myopathy risk. Suspend simvastatin during the course, or choose another antibiotic.", BNF_SIMVA),
  q("lq8", "Interactions", "What is the maximum simvastatin dose with amlodipine?", ["10 mg daily", "20 mg daily", "40 mg daily", "80 mg daily"], 1, "Amlodipine increases simvastatin exposure, so simvastatin should not exceed 20 mg daily with amlodipine (BNF/MHRA).", BNF_SIMVA),
  q("lq9", "Pregnancy", "A woman taking atorvastatin is planning a pregnancy. What do you advise?", ["Continue through pregnancy", "Stop the statin before trying to conceive", "Halve the dose", "Switch to simvastatin"], 1, "UK product information advises avoiding statins in pregnancy and stopping before planned conception (BNF timing pending clinical review). Discuss contraception when prescribing.", BNF_ATORVA),
  q("lq10", "Red flags", "Fasting triglycerides are 22 mmol/L, not explained by alcohol or poor glycaemic control. What do you do?", ["Repeat in 6 months", "Refer urgently for specialist review", "Start atorvastatin and review in a year", "Advise a low-fat diet only"], 1, "NICE advises urgent specialist referral when triglycerides exceed 20 mmol/L without alcohol or poor glycaemic control as the cause, because of pancreatitis risk.", NG238),
];
/** The audited source for each question (see item-sources.ts), as a label and the first source's link. */
export const lipidQuestionBank: TopicQuestion[] = lipidQuestionsRaw.map((x) => { const c = decisionSources[`lipid-question|${x.id}|${x.stem}|${x.id}`]; return c?.length ? { ...x, source: { label: citeLine(c), url: ref(c[0]!).url } } : x; });
