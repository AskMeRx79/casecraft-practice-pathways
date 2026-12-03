// Lipids pilot topic (DRAFT — pending clinical review). Fictional patients only; no patient-identifiable data.
// Summarised in our own words from the cited sources; NICE tables are not reproduced. Every decision option
// cites its source, and every case carries governance metadata. Prescribing safety is decided by the
// deterministic rules in lipid-prescribing.ts, never by free text.
import type { ActionCategory, CaseAction, Decision, DecisionOption, PathwayCase } from "./data";
import { draftGovernance } from "./topics";
import { withDecisionSources } from "./item-sources";

export const lipidSources = {
  ng238: { label: "NICE NG238 · CVD: risk assessment and reduction, including lipid modification", url: "https://www.nice.org.uk/guidance/ng238" },
  cg71: { label: "NICE CG71 · Familial hypercholesterolaemia", url: "https://www.nice.org.uk/guidance/cg71" },
  ta385: { label: "NICE TA385 · Ezetimibe for primary heterozygous-familial and non-familial hypercholesterolaemia", url: "https://www.nice.org.uk/guidance/ta385" },
  ta694: { label: "NICE TA694 · Bempedoic acid with ezetimibe for primary hypercholesterolaemia or mixed dyslipidaemia", url: "https://www.nice.org.uk/guidance/ta694" },
  ta733: { label: "NICE TA733 · Inclisiran for primary hypercholesterolaemia or mixed dyslipidaemia", url: "https://www.nice.org.uk/guidance/ta733" },
  nhseLipids: { label: "NHS England AAC · Summary of national guidance for lipid management (link to AAC pages; exact page pending check)", url: "https://www.england.nhs.uk/aac/" },
  nhseStatinIntolerance: { label: "NHS England AAC · Statin intolerance pathway (link to AAC pages; exact page pending check)", url: "https://www.england.nhs.uk/aac/" },
  bnfAtorvastatin: { label: "BNF · Atorvastatin", url: "https://bnf.nice.org.uk/drugs/atorvastatin/" },
  bnfSimvastatin: { label: "BNF · Simvastatin", url: "https://bnf.nice.org.uk/drugs/simvastatin/" },
  bnfEzetimibe: { label: "BNF · Ezetimibe", url: "https://bnf.nice.org.uk/drugs/ezetimibe/" },
  bnfBempedoic: { label: "BNF · Bempedoic acid", url: "https://bnf.nice.org.uk/drugs/bempedoic-acid/" },
  liverpool: { label: "University of Liverpool · HIV drug interactions checker", url: "https://www.hiv-druginteractions.org/checker" },
  samson: { label: "SAMSON · Wood et al. NEJM 2020;383:2182-4", url: "https://doi.org/10.1056/NEJMc2031173" },
  statinwise: { label: "StatinWISE · Herrett et al. BMJ 2021;372:n135", url: "https://doi.org/10.1136/bmj.n135" },
  reprieve: { label: "REPRIEVE · Grinspoon et al. NEJM 2023", url: "https://doi.org/10.1056/NEJMoa2304146" },
  clearOutcomes: { label: "CLEAR Outcomes · Nissen et al. NEJM 2023", url: "https://doi.org/10.1056/NEJMoa2215024" },
  orion: { label: "ORION-10/11 · Ray et al. NEJM 2020", url: "https://doi.org/10.1056/NEJMoa1912387" },
  bjgpFh: { label: "BJGP 2024 · Systematic review of FH case-finding in primary care records", url: "https://doi.org/10.3399/bjgp24X738141" },
} as const;
type SourceKey = keyof typeof lipidSources;
const src = (...keys: SourceKey[]) => keys.map((k) => lipidSources[k]);

const action = (id: string, category: ActionCategory, label: string, finding: string, key = false, alert = false): CaseAction => ({ id, category, label, finding, key, ...(alert ? { flag: "alert" as const } : {}) });
const option = (id: string, text: string, quality: DecisionOption["quality"], feedback: string, source: string, consequence: string): DecisionOption => ({ id, text: text.replace(/\.$/, ""), quality, feedback, source, consequence });
const decision = (id: string, prompt: string, requires: string[], options: DecisionOption[], sources: SourceKey[], steps?: string[]): Decision => ({
  id, prompt, context: "Commit to your reasoning before seeing the consequence.", requires, options, evidence: [], sources: src(...sources), ...(steps ? { steps } : {}),
});
const base = { fictional: true as const, status: "review_due" as const, topic: "lipids" as const, competencies: ["assessment", "reasoning", "pharmacology", "monitoring", "safety", "documentation"], steps: [] };

const lipidCasesRaw: PathwayCase[] = [
  // ---------------------------------------------------------------- Case 1 · Foundation
  { ...base, id: "lipids-cholesterol-high", title: "My Cholesterol Is High", complexity: "Foundation", minutes: 12, drugs: [],
    governance: draftGovernance("NICE NG238 (2023); NHS England AAC lipid management summary"),
    patient: { name: "Patient E", age: 52, sex: "Female", summary: "NHS Health Check results letter; no known cardiovascular disease." },
    opening: "The health check letter says my cholesterol is high. Do I need a statin?",
    initialFacts: [{ label: "Reason for visit", value: "Health check follow-up" }, { label: "Known CVD", value: "None" }, { label: "Regular medicines", value: "None" }],
    outcomes: ["Interpret a full lipid profile in the context of overall CVD risk", "Check secondary causes and lifestyle before treatment", "Agree a shared plan below the QRISK3 10% threshold"],
    learning: "Treatment for primary prevention follows overall 10-year CVD risk, not one cholesterol value. Exclude secondary causes, lead with lifestyle and smoking support, and share the decision. The same numbers after a heart attack would be above national secondary-prevention targets.",
    actions: [
      action("concerns", "Ask", "Ask about concerns and symptoms", "Worried because her brother started a statin. No chest pain, breathlessness or leg pain on walking. Would rather avoid tablets if she can.", true),
      action("family", "Review History", "Ask about family history", "Brother (58) takes a statin for high blood pressure and cholesterol. No parent or sibling had a heart attack or stroke before 60. No known familial hypercholesterolaemia."),
      action("lipids", "Check Results", "View the full lipid profile", "Non-fasting sample: total cholesterol 5.0, HDL 1.5, non-HDL 3.5, LDL 2.6 (calculated) and triglycerides 2.0 mmol/L.", true),
      action("qrisk", "Check Results", "Check 10-year cardiovascular risk", "QRISK3 7.9% over 10 years. No CVD, type 1 diabetes, CKD or familial hypercholesterolaemia, so QRISK3 applies.", true),
      action("secondary", "Check Results", "Check tests for secondary causes", "TSH 2.1 mU/L, HbA1c 38 mmol/mol, ALT 24 U/L, eGFR above 90, urine ACR 0.8 mg/mmol. No secondary cause found.", true),
      action("meds", "Check Medicines", "Review medicines and supplements", "No regular medicines. No steroids, antipsychotics, HIV treatment or supplements. Occasional ibuprofen for back pain.", true),
      action("obs", "Check Observations", "Review blood pressure and weight", "BP 138/86 mmHg on repeat. BMI 31 kg/m². Waist 94 cm."),
      action("lifestyle", "Lifestyle", "Explore smoking, alcohol, diet and activity", "Smokes 10 cigarettes a day and would like to stop. About 18 units of alcohol a week. Walks 20 minutes twice a week; takeaways three nights a week.", true),
    ],
    decisions: [
      decision("lc1", "How do you interpret her results?", ["lipids", "qrisk"], [
        option("a", "Overall 10-year risk guides treatment, not one value: QRISK3 7.9% with a full non-fasting profile including non-HDL.", "best", "Correct. In primary prevention, NICE uses QRISK3 to guide statin decisions. A non-fasting full profile, including non-HDL cholesterol, is enough.", "NICE NG238 · risk assessment and lipid measurement", "You can explain her personal risk rather than a single number."),
        option("b", "LDL 2.6 mmol/L is high, so start a statin to lower it.", "unsafe", "A single LDL value does not decide primary prevention. This skips risk assessment, secondary causes, lifestyle and her preferences.", "NICE NG238 · risk assessment", "She is started on a tablet without understanding why."),
        option("c", "Repeat a fasting sample before interpreting anything.", "acceptable", "Not needed. NICE does not require fasting for a full lipid profile; fasting matters mainly when triglycerides are very high. It delays the risk conversation.", "NICE NG238 · lipid measurement", "A second appointment adds nothing new."),
      ], ["ng238"]),
      decision("lc2", "Which checks for secondary causes come before any lipid treatment?", ["secondary", "meds"], [
        option("a", "TSH, HbA1c, ALT, U&E with eGFR, urine ACR and an alcohol history.", "best", "Correct. Hypothyroidism, diabetes, liver or kidney disease and alcohol excess raise lipids and change management, so check them before treating.", "NICE NG238 · baseline tests before lipid modification", "No secondary cause is found; you can focus on risk."),
        option("b", "None: her cholesterol is only mildly raised.", "unsafe", "Skipping these checks can miss treatable causes such as hypothyroidism, diabetes, liver disease or alcohol excess, and leaves no baseline for later monitoring.", "NICE NG238 · baseline tests", "A treatable cause could be missed."),
        option("c", "The same tests plus a routine CK for everyone.", "acceptable", "The core tests are right, but CK is not needed when there are no muscle symptoms. Routine CK adds cost and false alarms.", "NICE NG238 · statin safety (CK only with muscle symptoms)", "An unnecessary test may cause confusion later."),
      ], ["ng238"]),
      decision("lc3", "What lifestyle assessment and advice will you give?", ["lifestyle", "obs"], [
        option("a", "Personalised advice: stop-smoking support, cardioprotective diet, regular activity, alcohol within 14 units a week and weight reduction.", "best", "Correct. Lifestyle change lowers risk whatever the lipid result. Smoking cessation is her largest modifiable risk; tailor advice and offer referral.", "NICE NG238 · lifestyle; NHS England lipid summary", "She agrees a quit date and a walking plan."),
        option("b", "Skip lifestyle advice; a statin will deal with it.", "unsafe", "Lifestyle advice comes first in primary prevention. A statin does not address smoking, alcohol, activity or weight, which drive much of her risk.", "NICE NG238 · lifestyle before statins", "Her largest risk, smoking, is left untouched."),
        option("c", "Diet advice only.", "acceptable", "Diet matters, but this misses smoking, alcohol, activity and weight. Cover all modifiable risk factors and offer support services.", "NICE NG238 · lifestyle", "Smoking and alcohol are not addressed."),
      ], ["ng238", "nhseLipids"]),
      decision("lc4", "What plan do you agree today?", ["qrisk", "concerns"], [
        option("a", "QRISK3 under 10%: lifestyle first, explain her absolute risk, discuss that a statin is an option if she prefers one after discussion, and review risk.", "best", "Correct. NICE offers atorvastatin 20 mg at QRISK3 10% or more. Below 10%, a statin is not ruled out if she makes an informed choice. Lifestyle comes first.", "NICE NG238 · statins for primary prevention (wording pending clinical review)", "She chooses lifestyle change first with a planned review."),
        option("b", "Prescribe atorvastatin 80 mg today.", "unsafe", "80 mg is the secondary-prevention dose. For primary prevention NICE offers 20 mg, and only after a shared discussion at her level of risk.", "NICE NG238 · statin dose", "She is over-treated and may stop because of side effects."),
        option("c", "No treatment needed; no follow-up.", "acceptable", "No statin may be right, but this misses lifestyle support, her preferences and a plan to reassess risk.", "NICE NG238 · shared decision-making", "An opportunity to lower her risk is lost."),
      ], ["ng238"]),
      decision("lc5", "Contrast: the same LDL 2.6 and non-HDL 3.5 mmol/L in someone who had a heart attack and takes a statin. How do you read them?", ["lipids"], [
        option("a", "Above the NHS England secondary-prevention targets (LDL 2.0 or less, non-HDL 2.6 or less): check adherence and optimise treatment.", "best", "Correct. After CVD, national guidance sets lipid targets. These values are above target, so review adherence, statin intensity and add-on options.", "NHS England AAC lipid management summary; NICE NG238 · secondary prevention", "Treatment is optimised for a higher-risk person."),
        option("b", "At target: no change needed.", "unsafe", "These values are above the national secondary-prevention targets. Leaving treatment unchanged leaves avoidable risk after a heart attack.", "NHS England AAC lipid management summary", "Avoidable cardiovascular risk remains."),
        option("c", "Calculate QRISK3 to decide.", "unsafe", "QRISK3 is for people without CVD. After a heart attack, risk is already high; use secondary-prevention targets instead.", "NICE NG238 · who not to assess with QRISK3", "The risk tool underestimates the need for treatment."),
      ], ["nhseLipids", "ng238"]),
    ] },

  // ---------------------------------------------------------------- Case 2 · Foundation → Intermediate
  { ...base, id: "lipids-starting-statin", title: "Introducing a Statin", complexity: "Intermediate", minutes: 15, drugs: [],
    governance: draftGovernance("NICE NG238 (2023); BNF atorvastatin"),
    patient: { name: "Patient F", age: 61, sex: "Male", summary: "Returns after three months of lifestyle change to discuss a statin." },
    opening: "We talked about diet and walking. My risk is still 14%. Should I take the statin?",
    initialFacts: [{ label: "QRISK3", value: "14% (after lifestyle change)" }, { label: "Known CVD", value: "None" }, { label: "Regular medicines", value: "Amlodipine 10 mg once daily" }],
    outcomes: ["Share an absolute-risk statin decision", "Choose the NICE primary-prevention statin and check interactions", "Plan baseline tests, monitoring and counselling"],
    learning: "At QRISK3 10% or more after lifestyle discussion, NICE offers atorvastatin 20 mg for primary prevention. Share the absolute benefit, check interactions, take baseline lipids and ALT, then recheck at 2–3 months aiming for more than 40% non-HDL reduction.",
    actions: [
      action("preferences", "Ask", "Ask what matters to him", "Wants to know his own benefit in numbers. Happy with one tablet a day. Worried about muscle aches he read about online.", true),
      action("muscle", "Ask", "Ask about muscle symptoms", "No current muscle pain, weakness or cramps. No previous statin.", true),
      action("meds", "Check Medicines", "Reconcile medicines, allergies and interactions", "Amlodipine 10 mg once daily. Penicillin allergy (rash), so clarithromycin was used twice last year for chest infections. No supplements or grapefruit juice.", true, true),
      action("baseline", "Check Results", "View baseline bloods", "Full lipid profile: total cholesterol 6.1, HDL 1.2, non-HDL 4.9, triglycerides 1.8 mmol/L. ALT 28 U/L, HbA1c 40, TSH normal, eGFR 78, urine ACR below 3.", true),
      action("qrisk", "Check Results", "Check 10-year cardiovascular risk", "QRISK3 14% after three months of lifestyle change (was 15%). No CVD, CKD, type 1 diabetes or FH.", true),
      action("history", "Review History", "Review history", "Hypertension, controlled. No liver disease, hypothyroidism or diabetes. Drinks about 10 units a week."),
      action("obs", "Check Observations", "Review blood pressure and weight", "BP 132/80 mmHg. BMI 28 kg/m², down from 29."),
      action("lifestyle", "Lifestyle", "Review lifestyle changes", "Walks 30 minutes five days a week. Stopped smoking five years ago. Has switched to a Mediterranean-style diet."),
    ],
    decisions: [
      decision("ls1", "How do you present the statin decision?", ["preferences", "qrisk"], [
        option("a", "Explain his absolute 10-year risk (14%), the likely benefit and side effects of a statin, and support his choice.", "best", "Correct. A shared decision uses absolute risk and the person's values. NICE decision aids show benefit per 100 people treated.", "NICE NG238 · shared decision-making about statins", "He decides with clear numbers and starts treatment."),
        option("b", "Tell him the statin is mandatory at his risk.", "unsafe", "Statins for primary prevention are an offer, not an instruction. Ignoring his concerns risks poor adherence and undermines informed consent.", "NICE NG238 · shared decision-making", "He stops the tablet after a week."),
        option("c", "Quote only the relative risk reduction.", "acceptable", "Relative reductions overstate benefit for an individual. Add absolute risk and side effects so the choice is informed.", "NICE NG238 · shared decision-making", "He agrees, but without a full picture."),
      ], ["ng238"]),
      decision("ls2", "Which statin and dose fit primary prevention?", ["qrisk", "baseline"], [
        option("a", "Atorvastatin 20 mg once daily.", "best", "Correct. NICE offers atorvastatin 20 mg for primary prevention when QRISK3 is 10% or more, after lifestyle discussion.", "NICE NG238 · statins for primary prevention; BNF atorvastatin", "A proportionate, evidence-based start."),
        option("b", "Simvastatin 40 mg once daily.", "unsafe", "With amlodipine, simvastatin should not exceed 20 mg daily because of myopathy risk. Simvastatin 40 mg is also not the NICE first choice.", "BNF simvastatin interactions (amlodipine)", "Myopathy risk rises with an avoidable interaction."),
        option("c", "Atorvastatin 80 mg once daily.", "acceptable", "80 mg is the secondary-prevention dose. For primary prevention NICE starts at 20 mg and titrates only if needed.", "NICE NG238 · statin dose", "Higher dose without added indication."),
      ], ["ng238", "bnfAtorvastatin", "bnfSimvastatin"]),
      decision("ls3", "Which baseline checks do you need?", ["baseline", "muscle"], [
        option("a", "Full lipid profile, ALT, HbA1c and renal function; TSH only with thyroid symptoms, and CK only with unexplained muscle symptoms.", "best", "Correct. These are the NICE baseline tests. TSH is measured only with symptoms of thyroid disease, and CK only with persistent unexplained muscle pain.", "NICE NG238 · baseline tests and statin safety", "A clean baseline for monitoring."),
        option("b", "No baseline bloods; just start.", "unsafe", "Without baseline lipids and ALT you cannot judge response or liver safety, and secondary causes may be missed.", "NICE NG238 · baseline tests", "Monitoring cannot be interpreted."),
        option("c", "The same tests plus routine CK.", "acceptable", "CK without muscle symptoms is not recommended; it adds cost and can cause unnecessary worry.", "NICE NG238 · statin safety", "A borderline CK causes needless concern."),
      ], ["ng238"]),
      decision("ls4", "What interaction plan do you record?", ["meds"], [
        option("a", "Atorvastatin 20 mg is fine with amlodipine. If clarithromycin is needed, check the BNF and pause or limit the statin during the course.", "best", "Correct. Macrolides such as clarithromycin raise statin levels and myopathy risk. Amlodipine limits simvastatin, not atorvastatin at this dose.", "BNF atorvastatin and simvastatin interactions", "Future antibiotic courses are handled safely."),
        option("b", "No interactions to consider.", "unsafe", "Clarithromycin is a strong CYP3A4 inhibitor and can increase statin exposure and myopathy risk. Record a plan.", "BNF atorvastatin interactions", "A future macrolide course causes myopathy."),
        option("c", "Stop amlodipine before starting a statin.", "unsafe", "Unnecessary and harmful. Amlodipine does not stop atorvastatin 20 mg, and stopping it would leave his blood pressure untreated.", "BNF atorvastatin interactions", "Blood pressure control is lost."),
      ], ["bnfAtorvastatin", "bnfSimvastatin"]),
      decision("ls5", "What monitoring and counselling do you agree?", ["baseline", "muscle"], [
        option("a", "Recheck lipids and ALT at 2–3 months aiming for more than 40% non-HDL reduction; ALT again at 12 months; check adherence; report unexplained muscle pain, weakness or dark urine.", "best", "Correct. NICE uses a non-HDL reduction above 40% as the response check, with ALT within 3 months and at 12 months.", "NICE NG238 · monitoring statin treatment", "Response and safety are checked on time."),
        option("b", "Annual review only; no repeat bloods.", "unsafe", "Missing the early check means poor response, non-adherence or raised ALT go unnoticed for a year.", "NICE NG238 · monitoring", "Treatment failure is found late."),
        option("c", "Recheck lipids at 2–3 months but give no muscle-symptom advice.", "acceptable", "The timing is right, but he needs to know which symptoms to report and when to seek help.", "NICE NG238 · monitoring and counselling", "He stops the statin at the first ache."),
      ], ["ng238", "bnfAtorvastatin"]),
    ] },

  // ---------------------------------------------------------------- Case 3 · Advanced
  { ...base, id: "lipids-statin-intolerance", title: "I Can’t Take Statins", complexity: "Advanced", minutes: 18, drugs: [],
    governance: draftGovernance("NICE NG238 (2023); NHS England statin intolerance pathway; SAMSON (NEJM 2020); StatinWISE (BMJ 2021)"),
    patient: { name: "Patient G", age: 68, sex: "Female", summary: "Primary prevention; stopped two statins because of aches." },
    opening: "Every statin makes my legs ache. I don’t want to try another one.",
    initialFacts: [{ label: "QRISK3", value: "18%" }, { label: "Lipid treatment", value: "None (stopped two statins)" }, { label: "Record", value: "‘Statin intolerant?’ added after second attempt" }],
    outcomes: ["Assess muscle symptoms in a structured way, including CK and other causes", "Avoid labelling intolerance before a fair rechallenge", "Plan a nocebo-aware rechallenge, documentation and non-statin options"],
    learning: "Most people who stop a statin for aches can take one again. Take a structured history, check CK and other causes, treat what you find, then rechallenge with a different statin, lower dose or intermittent dosing. Document every attempt before moving to ezetimibe or other options.",
    actions: [
      action("symptoms", "Ask", "Take a structured muscle-symptom history", "Symmetrical aching in thighs and calves from week 3 of atorvastatin 20 mg. No weakness, no dark urine. Settled within two weeks of stopping.", true),
      action("context", "Ask", "Ask about exercise, mood and other changes", "Started a new exercise class the same month. Tired and low lately; rarely outdoors in winter.", true),
      action("examine", "Examine", "Examine muscles and reflexes", "Normal proximal power. No muscle tenderness. Ankle reflexes slow to relax."),
      action("meds", "Check Medicines", "Review each statin attempt and other medicines", "Simvastatin 40 mg (2022): stopped after two weeks; a clarithromycin course overlapped. Atorvastatin 20 mg (2024): stopped herself after four weeks. Now takes omeprazole only.", true, true),
      action("ck", "Check Results", "Review CK results", "CK during atorvastatin symptoms: 210 U/L (upper limit 200). Today, off statins: 150 U/L.", true),
      action("tests", "Check Results", "Check thyroid, vitamin D and other bloods", "TSH 14.2 mU/L with free T4 8 pmol/L (below range): overt hypothyroidism. Vitamin D 22 nmol/L. eGFR 72, ALT normal.", true, true),
      action("history", "Review History", "Review history and risk", "Hypertension. No CVD or diabetes. QRISK3 18%. Total cholesterol 6.4, non-HDL 4.9 mmol/L.", true),
      action("beliefs", "Lifestyle", "Explore beliefs and expectations", "Has read online that statins damage muscles; expects aches. Would try again if she could stop safely.", true),
    ],
    decisions: [
      decision("li1", "How do you assess her muscle symptoms?", ["symptoms", "context", "ck"], [
        option("a", "Structured history (timing, symmetry, site, severity), look for other causes (exercise, hypothyroidism, vitamin D, interacting drugs) and check CK.", "best", "Correct. A structured assessment separates statin-associated symptoms from other causes, many of which are treatable.", "NHS England statin intolerance pathway; NICE NG238 · statin safety", "Two treatable contributors are found."),
        option("b", "Accept the aches as statin intolerance.", "unsafe", "Accepting symptoms without assessment misses other causes and denies her an effective treatment.", "NHS England statin intolerance pathway", "She loses a treatment she could probably take."),
        option("c", "Check CK only.", "acceptable", "CK helps, but most statin-associated symptoms occur with a normal CK. History and other causes matter more.", "NHS England statin intolerance pathway", "Other causes are missed."),
      ], ["nhseStatinIntolerance", "ng238"]),
      decision("li2", "Her CK was 210 U/L (upper limit 200). Which CK rule applies?", ["ck"], [
        option("a", "Below 5 times the upper limit: the statin is unlikely to be the cause; look for other causes and continue or rechallenge. 5 times or more with symptoms: stop and reassess. Above 10 times, or any rhabdomyolysis features: stop and assess urgently.", "best", "Correct. A minor CK rise does not rule out statins. NICE: with symptoms and CK below 5 times the upper limit, reassure and look for other causes. The statin's SPC advises stopping above 5 times.", "NHS England statin intolerance pathway (CK bands; GP to confirm current version)", "You can plan a safe rechallenge."),
        option("b", "Any CK above the upper limit means never use a statin.", "unsafe", "A mild CK rise is common, including after exercise. Ruling out statins on this basis removes protection without good reason.", "NHS England statin intolerance pathway", "Her CVD risk stays untreated."),
        option("c", "Ignore CK and decide on symptoms alone.", "acceptable", "Symptoms guide most decisions, but CK identifies the rare serious cases that need stopping or urgent review.", "NICE NG238 · statin safety", "A serious muscle problem could be missed."),
      ], ["ng238", "nhseStatinIntolerance"]),
      decision("li3", "Is she statin intolerant?", ["meds", "tests", "history"], [
        option("a", "Not yet: simvastatin overlapped clarithromycin and hypothyroidism was untreated. Treat her thyroid and vitamin D, then plan a fair rechallenge.", "best", "Correct. Two confounded attempts are not intolerance. Hypothyroidism raises cholesterol and myopathy risk; treat it first.", "NHS England statin intolerance pathway; NICE NG238 · secondary causes", "A fair rechallenge becomes possible."),
        option("b", "Code ‘statin intolerant’ now and stop statins permanently.", "unsafe", "Unsafe and incomplete: labelling after confounded attempts, without treating causes or rechallenging, removes effective treatment.", "NHS England statin intolerance pathway", "A permanent label blocks future treatment."),
        option("c", "Restart atorvastatin 20 mg today unchanged.", "acceptable", "A rechallenge is reasonable, but untreated hypothyroidism makes recurrence likely. Treat it first and agree a plan.", "NICE NG238 · secondary causes", "Symptoms recur and confidence falls."),
      ], ["nhseStatinIntolerance", "ng238"]),
      decision("li4", "How do you discuss a rechallenge?", ["beliefs", "symptoms"], [
        option("a", "Explain SAMSON and StatinWISE (most aches also occur on placebo), then offer a different statin at a low dose or alternate-day dosing, with a clear plan to stop if symptoms return.", "best", "Correct. In StatinWISE, muscle symptoms were similar on atorvastatin 20 mg and placebo; two-thirds of completers restarted. SAMSON showed most symptoms occur on placebo too.", "StatinWISE doi:10.1136/bmj.n135; SAMSON doi:10.1056/NEJMc2031173", "She agrees a trial she feels in control of."),
        option("b", "Tell her the aches are imaginary.", "unsafe", "Symptoms are real even when not caused by the drug. Dismissing them damages trust and makes a rechallenge less likely.", "SAMSON doi:10.1056/NEJMc2031173", "She declines all future treatment."),
        option("c", "Prescribe a new statin without discussing evidence.", "acceptable", "A rechallenge is right, but without explaining the evidence and an exit plan she is likely to stop again.", "NHS England statin intolerance pathway", "She stops at the first ache."),
      ], ["statinwise", "samson", "nhseStatinIntolerance"]),
      decision("li5", "What do you record, and what comes after statins?", ["meds", "ck"], [
        option("a", "Record each attempt (statin, dose, duration, symptoms, CK, outcome). If fair rechallenges fail, consider ezetimibe (NICE TA385), then bempedoic acid with ezetimibe (NICE TA694).", "best", "Correct. A complete record supports future decisions and technology-appraisal eligibility for non-statin options.", "NHS England statin intolerance pathway; NICE TA385; NICE TA694", "The next clinician sees exactly what was tried."),
        option("b", "Record ‘statin intolerant’ with no details and stop lipid treatment.", "unsafe", "A bare label is incomplete and unsafe: it blocks rechallenge and gives no basis for non-statin options.", "NHS England statin intolerance pathway", "She is left untreated at 18% risk."),
        option("c", "Go straight to inclisiran.", "acceptable", "Not eligible: NICE TA733 covers people with previous cardiovascular events. She is in primary prevention.", "NICE TA733 eligibility (pending review)", "The request is declined and time is lost."),
      ], ["nhseStatinIntolerance", "ta385", "ta694", "ta733"]),
    ] },

  // ---------------------------------------------------------------- Case 4 · Advanced
  { ...base, id: "lipids-familial-hypercholesterolaemia", title: "Familial Hypercholesterolaemia", complexity: "Advanced", minutes: 18, drugs: [],
    governance: draftGovernance("NICE CG71; NICE NG238 (2023); BJGP 2024 systematic review"),
    patient: { name: "Patient H", age: 38, sex: "Female", summary: "Very high cholesterol found at a contraception review." },
    opening: "My dad had a heart attack at 48. The nurse said my cholesterol is very high.",
    initialFacts: [{ label: "Total cholesterol", value: "9.4 mmol/L" }, { label: "Family history", value: "Father: MI aged 48" }, { label: "Regular medicines", value: "Progestogen-only implant" }],
    outcomes: ["Recognise possible FH and why QRISK3 does not apply", "Start high-intensity statin treatment while referring", "Arrange specialist and cascade testing; find others through records searches"],
    learning: "Very high cholesterol with premature heart disease in a parent and tendon xanthomata suggests familial hypercholesterolaemia. Exclude secondary causes, do not use QRISK3, start high-intensity statin treatment, and refer to the FH service for genetic and cascade testing of relatives.",
    actions: [
      action("family", "Ask", "Ask about family history", "Father: heart attack aged 48. Paternal aunt has ‘high cholesterol’. Brother aged 35. Two children aged 9 and 12.", true),
      action("examine", "Examine", "Examine for xanthomata and arcus", "Thickened Achilles tendons with nodular tendon xanthomata. No corneal arcus. BP 124/78 mmHg, BMI 24.", true, true),
      action("lipids", "Check Results", "View lipid profile", "Non-fasting: total cholesterol 9.4, HDL 1.4, non-HDL 8.0, LDL 7.0 (calculated), triglycerides 2.2 mmol/L. Repeat after two weeks: total cholesterol 9.2.", true, true),
      action("secondary", "Check Results", "Check tests for secondary causes", "TSH 1.8 mU/L, HbA1c 35, ALT 22, eGFR 98, urine ACR normal. Alcohol about 4 units a week.", true),
      action("meds", "Check Medicines", "Review medicines and contraception", "Progestogen-only implant, inserted last year. No other medicines.", true),
      action("history", "Review History", "Review history and pregnancy plans", "No chest pain or CVD. Not planning a pregnancy at present; may want another child in a few years.", true),
      action("search", "Review History", "Look at the practice records search", "Practice pharmacist asks whether to run a records search for possible FH across the practice list.", true),
      action("lifestyle", "Lifestyle", "Explore lifestyle", "Non-smoker. Cycles to work. Healthy diet already."),
    ],
    decisions: [
      decision("lf1", "What do these findings suggest?", ["family", "examine", "lipids"], [
        option("a", "Clinically definite FH on Simon Broome criteria: total cholesterol above 7.5 mmol/L (LDL above 4.9) with tendon xanthomata; her father’s early heart attack supports it.", "best", "Correct. NICE advises suspecting FH when total cholesterol is above 7.5 mmol/L, or with a personal or family history of premature coronary heart disease. Tendon xanthomata in the patient make it definite FH on Simon Broome criteria; DNA testing confirms it.", "NICE CG71 · diagnosis (Simon Broome criteria); NICE NG238 · identifying FH", "FH is recognised early."),
        option("b", "Reassure: she is young, so her risk is low.", "unsafe", "Lifelong high LDL from FH carries high risk at a young age. Missing FH leaves her and her relatives untreated.", "NICE CG71 · diagnosis", "Her family's risk goes unrecognised."),
        option("c", "Repeat lipids in six months before deciding.", "acceptable", "Already repeated and still very high. Waiting delays treatment and referral.", "NICE CG71", "Six months of avoidable exposure."),
      ], ["cg71", "ng238"]),
      decision("lf2", "How do you assess her risk?", ["secondary"], [
        option("a", "Exclude secondary causes and do not use QRISK3: it is not valid in FH, where risk is already high.", "best", "Correct. NICE says not to use risk tools such as QRISK3 in people with FH; they underestimate risk.", "NICE NG238 · who not to assess with QRISK3; NICE CG71", "Treatment is not delayed by a misleading score."),
        option("b", "Calculate QRISK3 and treat only if 10% or more.", "unsafe", "QRISK3 underestimates risk in FH. A low score at 38 could wrongly stop treatment.", "NICE NG238 · who not to assess with QRISK3", "She is wrongly reassured."),
        option("c", "Skip the secondary-cause tests: the family history explains it.", "acceptable", "FH is likely, but hypothyroidism, diabetes, liver or kidney disease can coexist and should be excluded.", "NICE CG71 · diagnosis", "A coexisting cause could be missed."),
      ], ["ng238", "cg71"]),
      decision("lf3", "What treatment do you start while referring?", ["meds", "history"], [
        option("a", "Offer high-intensity statin treatment (for example atorvastatin 80 mg, or as the specialist advises) and discuss contraception and stopping before a planned pregnancy.", "best", "Correct. NICE recommends high-intensity statin treatment in adults with FH, aiming for more than 50% LDL reduction. Statins should be stopped before planned conception.", "NICE CG71 · treatment; BNF atorvastatin (pregnancy)", "LDL falls while she waits for the clinic."),
        option("b", "Start atorvastatin 80 mg without asking about pregnancy plans.", "unsafe", "Statins are contraindicated in pregnancy. Discuss contraception and planning before prescribing to a woman who may conceive.", "BNF atorvastatin (pregnancy); NICE CG71", "Risk of fetal exposure."),
        option("c", "Atorvastatin 20 mg as for primary prevention.", "acceptable", "Too low for FH. NICE aims for more than 50% LDL reduction, which usually needs a high-intensity statin.", "NICE CG71 · treatment", "LDL stays very high."),
      ], ["cg71", "bnfAtorvastatin"]),
      decision("lf4", "Who else needs action?", ["family"], [
        option("a", "Refer to the lipid clinic or FH service for genetic testing and cascade testing of first-degree relatives, including her children.", "best", "Correct. NICE recommends specialist confirmation, DNA testing where possible and cascade testing of relatives, with children of an affected parent offered a DNA test at the earliest opportunity.", "NICE CG71 · referral and cascade testing", "Her brother and children are tested."),
        option("b", "No referral; children are too young to test.", "unsafe", "Children of a parent with FH should be offered a DNA test at the earliest opportunity, and a statin by age 10 if affected. Delay misses treatable risk.", "NICE CG71 · children and young people", "Her children's FH goes undiagnosed."),
        option("c", "Ask her to tell relatives to see their GP.", "acceptable", "A start, but structured cascade testing through the FH service finds far more affected relatives.", "NICE CG71 · cascade testing", "Some relatives are never tested."),
      ], ["cg71"]),
      decision("lf5", "Should the practice search its records for FH?", ["search"], [
        option("a", "Yes: search for very high cholesterol (for example total cholesterol above 9.0 mmol/L at 30 or older, above 7.5 under 30), then assess each person for FH.", "best", "Correct. FH affects about 1 in 250 people and most are undiagnosed. Systematic records searches improve detection; thresholds pending review.", "NICE CG71 · case-finding; BJGP 2024 doi:10.3399/bjgp24X738141", "More families are identified and treated."),
        option("b", "Start statins for everyone flagged, without assessment.", "unsafe", "A search only flags people. Each needs assessment for secondary causes and FH criteria before treatment.", "NICE CG71 · diagnosis", "Some are treated for the wrong reason."),
        option("c", "Not needed: FH is rare.", "acceptable", "FH is common (about 1 in 250) and mostly undiagnosed. The NHS Long Term Plan aimed to raise detection to 25%.", "NICE CG71; NHS Long Term Plan", "Undiagnosed families stay at risk."),
      ], ["cg71", "bjgpFh"]),
    ] },

  // ---------------------------------------------------------------- Case 5 · Complex
  { ...base, id: "lipids-hiv-interactions", title: "HIV, Statins and Interactions", complexity: "Complex", minutes: 18, drugs: [],
    governance: draftGovernance("REPRIEVE (NEJM 2023); BNF; University of Liverpool HIV interaction checker; BHIVA/EACS (wording flagged for review)"),
    patient: { name: "Patient I", age: 48, sex: "Male", summary: "Living with HIV on a cobicistat-boosted regimen; asked by his HIV clinic about a statin." },
    opening: "My HIV clinic said to ask you about a statin. I already take a lot of tablets.",
    initialFacts: [{ label: "HIV", value: "Undetectable viral load" }, { label: "Antiretrovirals", value: "Darunavir/cobicistat with emtricitabine/tenofovir alafenamide" }, { label: "QRISK3", value: "7.5%" }],
    outcomes: ["Weigh statin benefit in people with HIV using REPRIEVE", "Choose a statin after an interaction check and HIV team discussion", "Compare transplant immunosuppression interactions"],
    learning: "People with HIV have higher cardiovascular risk than scores suggest. REPRIEVE showed fewer major events with pitavastatin at low-to-moderate risk. Boosted regimens raise levels of some statins: always use the Liverpool checker, avoid simvastatin, and agree the plan with the HIV team.",
    actions: [
      action("concerns", "Ask", "Ask about concerns and pill burden", "Worried about more tablets but wants to stay well. Would take one if the benefit is real.", true),
      action("meds", "Check Medicines", "Reconcile antiretrovirals and other medicines", "Darunavir/cobicistat 800/150 mg with emtricitabine/tenofovir alafenamide, once daily, prescribed by the HIV clinic. No other medicines or supplements.", true, true),
      action("bloods", "Check Results", "View HIV markers and bloods", "Viral load undetectable; CD4 620. Total cholesterol 5.6, HDL 1.1, non-HDL 4.5, triglycerides 2.0 mmol/L. ALT 30, eGFR 84, HbA1c 39.", true),
      action("qrisk", "Check Results", "Check cardiovascular risk", "QRISK3 7.5%. QRISK3 does not include HIV as a risk factor, so it may underestimate his risk.", true),
      action("history", "Review History", "Review history", "HIV diagnosed 12 years ago. Ex-smoker (stopped two years ago). No CVD, diabetes or CKD."),
      action("comparison", "Review History", "Open the comparison: transplant recipient", "Comparison patient: 55-year-old kidney transplant recipient on ciclosporin and mycophenolate needs a statin.", true),
      action("lifestyle", "Lifestyle", "Explore lifestyle", "Walks daily. Drinks about 8 units a week. Wants to stay smoke-free."),
    ],
    decisions: [
      decision("lh1", "Should you offer a statin?", ["concerns", "qrisk", "bloods"], [
        option("a", "Discuss a statin: REPRIEVE showed fewer major cardiovascular events with pitavastatin in people with HIV aged 40–75 at low-to-moderate risk, and QRISK3 may underestimate his risk.", "best", "Correct. REPRIEVE found pitavastatin 4 mg reduced major cardiovascular events (hazard ratio 0.65). BHIVA guidance (2023, updated 2024) recommends offering a statin to everyone with HIV aged 40 or over, whatever the risk score.", "REPRIEVE doi:10.1056/NEJMoa2304146; BHIVA rapid guidance on statins (2023, updated 2024)", "He makes an informed choice."),
        option("b", "No statin: QRISK3 is under 10%.", "acceptable", "QRISK3 does not include HIV and may underestimate risk. Discuss the REPRIEVE evidence and his preferences before deciding.", "REPRIEVE doi:10.1056/NEJMoa2304146", "A likely benefit is not discussed."),
        option("c", "Start simvastatin today; the HIV clinic need not know.", "unsafe", "Simvastatin is contraindicated with cobicistat-boosted regimens, and the HIV team must know about new medicines.", "BNF simvastatin interactions; Liverpool HIV interaction checker", "Serious myopathy risk."),
      ], ["reprieve", "liverpool"]),
      decision("lh2", "Which statin approach is safest with his regimen?", ["meds"], [
        option("a", "Atorvastatin at a dose checked against his boosted regimen (BHIVA’s alternative while pitavastatin, its first choice, is not available in the UK), after using the Liverpool checker and agreeing with the HIV team.", "best", "Correct. BHIVA recommends pitavastatin 4 mg when available in the UK, otherwise atorvastatin 20 mg. Cobicistat raises atorvastatin, rosuvastatin and pravastatin levels to different degrees, so take the dose limit from the Liverpool checker and BNF; do not rely on memory.", "BHIVA rapid guidance on statins (2023, updated 2024); Liverpool HIV interaction checker; BNF", "A safe, agreed choice."),
        option("b", "Simvastatin 40 mg once daily.", "unsafe", "Contraindicated: cobicistat and ritonavir greatly raise simvastatin levels, risking rhabdomyolysis.", "BNF simvastatin interactions; Liverpool HIV interaction checker", "Risk of rhabdomyolysis."),
        option("c", "Atorvastatin 20 mg as standard, no check needed.", "acceptable", "Atorvastatin levels rise with boosted regimens. It may be usable at a reduced dose, but only after an interaction check.", "Liverpool HIV interaction checker; BNF atorvastatin", "Higher exposure than expected."),
      ], ["liverpool", "bnfSimvastatin", "bnfAtorvastatin", "reprieve"]),
      decision("lh3", "What monitoring and communication do you plan?", ["bloods"], [
        option("a", "Lipids and ALT at 2–3 months and 12 months, muscle-symptom advice, a letter to the HIV clinic, and a fresh interaction check whenever antiretrovirals change.", "best", "Correct. Standard statin monitoring applies, and antiretroviral switches can change statin exposure.", "NICE NG238 · monitoring; Liverpool HIV interaction checker", "Changes are caught early."),
        option("b", "No need to tell the HIV clinic.", "unsafe", "The HIV team may change his regimen; without knowing about the statin they cannot check interactions.", "Liverpool HIV interaction checker", "A future switch causes an interaction."),
        option("c", "Monitor lipids only.", "acceptable", "Lipids matter, but ALT, muscle symptoms and interaction re-checks are part of safe monitoring.", "NICE NG238 · monitoring", "A side effect is missed."),
      ], ["ng238", "liverpool"]),
      decision("lh4", "Comparison: the transplant recipient on ciclosporin needs a statin. What do you do?", ["comparison"], [
        option("a", "Check the BNF and SPC: simvastatin and rosuvastatin are contraindicated with ciclosporin and other statins need dose limits. Agree the choice with the transplant team.", "best", "Correct. Ciclosporin markedly raises statin levels. Exact limits come from the BNF/SPC, pending clinical review.", "BNF statin interactions (ciclosporin); product SPCs", "A safe statin is agreed with the specialists."),
        option("b", "Simvastatin 40 mg as usual.", "unsafe", "Simvastatin is contraindicated with ciclosporin because of rhabdomyolysis risk.", "BNF simvastatin interactions", "Risk of rhabdomyolysis."),
        option("c", "Any statin at a standard dose if CK is normal.", "acceptable", "A normal CK does not prevent interaction-driven myopathy. Choice and dose depend on the interaction.", "BNF statin interactions", "Interaction risk is ignored."),
      ], ["bnfSimvastatin", "bnfAtorvastatin"]),
    ] },

  // ---------------------------------------------------------------- Case 6 · Complex
  { ...base, id: "lipids-ezetimibe-bempedoic", title: "Ezetimibe, Then Bempedoic Acid", complexity: "Complex", minutes: 18, drugs: [],
    governance: draftGovernance("NICE TA385; NICE TA694; NICE TA733; CLEAR Outcomes (NEJM 2023); ORION-10/11 (NEJM 2020); NHS England AAC lipid summary"),
    patient: { name: "Patient J", age: 63, sex: "Male", summary: "Heart attack two years ago; documented intolerance of higher statin doses." },
    opening: "I’ve tried everything the cardiologist suggested. My cholesterol still isn’t where you want it.",
    initialFacts: [{ label: "History", value: "MI two years ago" }, { label: "Statin", value: "Rosuvastatin 5 mg twice weekly (maximum tolerated)" }, { label: "LDL", value: "3.4 mmol/L" }],
    outcomes: ["Check adherence before adding treatment", "Add ezetimibe, then consider bempedoic acid with ezetimibe under NICE TA694", "Counsel on safety and know when inclisiran or referral fits"],
    learning: "After a heart attack, aim for national lipid targets. Check adherence first, add ezetimibe (TA385), and if LDL is still above target with documented statin intolerance consider bempedoic acid with ezetimibe (TA694). Inclisiran (TA733) or specialist referral fit when LDL stays high despite maximum tolerated therapy.",
    actions: [
      action("adherence", "Ask", "Ask about adherence and timing", "Takes rosuvastatin every Monday and Thursday; pharmacy records match. Follows a cardioprotective diet.", true),
      action("intolerance", "Review History", "Review the documented statin intolerance", "Atorvastatin 80 mg: muscle pain with CK 6 times the upper limit. Atorvastatin 40 mg: pain recurred, CK normal. Daily rosuvastatin 10 mg: pain recurred. All recorded with dates.", true, true),
      action("meds", "Check Medicines", "Reconcile medicines", "Rosuvastatin 5 mg twice weekly, aspirin 75 mg, bisoprolol 2.5 mg, ramipril 5 mg. No simvastatin, fibrate or supplements.", true),
      action("lipids", "Check Results", "View lipid results", "LDL 3.4, non-HDL 4.1 mmol/L. ALT 25, eGFR 70, HbA1c 41.", true),
      action("followup", "Check Results", "View results three months after ezetimibe", "On ezetimibe 10 mg for three months, taken daily: LDL 2.8, non-HDL 3.5 mmol/L. Still above target.", true),
      action("gout", "Review History", "Ask about gout and tendon problems", "One attack of gout five years ago; urate not rechecked since. No tendon problems.", true),
      action("lifestyle", "Lifestyle", "Review lifestyle", "Non-smoker since his MI. Cardiac rehab completed. Walks most days."),
    ],
    decisions: [
      decision("le1", "LDL is 3.4 mmol/L. What comes first?", ["adherence", "lipids", "intolerance"], [
        option("a", "Confirm adherence, timing, diet and the documented intolerance before adding treatment.", "best", "Correct. Adherence and the intolerance record decide the next step. He is above the NHS England targets (LDL 2.0 or less, non-HDL 2.6 or less).", "NHS England AAC lipid management summary", "You know the gap is real, not missed doses."),
        option("b", "Rechallenge atorvastatin 80 mg.", "unsafe", "Atorvastatin 80 mg caused muscle pain with CK 6 times the upper limit. Repeating it ignores documented harm.", "NICE NG238 · statin safety; NHS England statin intolerance pathway", "Risk of serious muscle injury."),
        option("c", "Add a new drug without checking adherence.", "acceptable", "Adding treatment may be right, but confirm adherence first; missed doses are a common cause of poor response.", "NHS England AAC lipid management summary", "A new drug may treat a non-problem."),
      ], ["nhseLipids", "nhseStatinIntolerance", "ng238"]),
      decision("le2", "Adherence is good. What do you add?", ["meds", "intolerance"], [
        option("a", "Add ezetimibe 10 mg once daily and recheck lipids in 2–3 months.", "best", "Correct. NICE TA385 supports ezetimibe with a statin when titration is limited by intolerance.", "NICE TA385; BNF ezetimibe", "LDL falls further."),
        option("b", "Add gemfibrozil.", "unsafe", "Gemfibrozil with a statin markedly increases myopathy risk, and NICE does not recommend fibrates for CVD prevention.", "BNF statin interactions; NICE NG238 · fibrates", "Myopathy risk rises sharply."),
        option("c", "Stop the statin and use ezetimibe alone.", "acceptable", "He tolerates his current statin regimen. Stopping it loses LDL lowering; add ezetimibe instead.", "NICE TA385", "LDL rises again."),
      ], ["ta385", "bnfEzetimibe", "ng238"]),
      decision("le3", "Three months later LDL is 2.8 mmol/L. What next?", ["followup"], [
        option("a", "Discuss bempedoic acid 180 mg with ezetimibe 10 mg (separate or fixed-dose tablet) under NICE TA694. CLEAR Outcomes showed fewer cardiovascular events.", "best", "Correct. CLEAR Outcomes: major events 11.7% vs 13.3% (hazard ratio 0.87); LDL about 21% lower than placebo. TA694 is for people who cannot take or tolerate statins: confirm his low-dose statin fits local eligibility. At LDL 2.6 or more after a heart attack, inclisiran (TA733) is also an option.", "NICE TA694; CLEAR Outcomes doi:10.1056/NEJMoa2215024", "LDL moves towards target."),
        option("b", "Increase to atorvastatin 80 mg again.", "unsafe", "His documented reaction included CK 6 times the upper limit. Re-escalating ignores that intolerance.", "NHS England statin intolerance pathway", "Risk of serious muscle injury."),
        option("c", "Refer for a PCSK9 inhibitor now.", "acceptable", "NICE PCSK9 thresholds are higher than his LDL. Check eligibility before referring; oral options come first.", "NICE technology appraisals (PCSK9 thresholds pending review)", "The referral is declined."),
      ], ["ta694", "clearOutcomes"]),
      decision("le4", "What safety counselling and checks go with bempedoic acid?", ["gout", "meds"], [
        option("a", "Explain raised uric acid and gout risk (check urate), report tendon pain, limit simvastatin to 20 mg daily (never above 40 mg), not in pregnancy, and recheck lipids at about 3 months.", "best", "Correct. These are the key SPC warnings; check the SPC for the full list.", "BNF bempedoic acid; bempedoic acid SPC", "He knows what to watch for."),
        option("b", "No counselling: it is like a statin without side effects.", "unsafe", "Bempedoic acid can raise uric acid and trigger gout, and has a tendon rupture warning. He has had gout.", "BNF bempedoic acid", "A gout flare is mistaken for intolerance."),
        option("c", "Counsel on muscle symptoms only.", "acceptable", "Muscle symptoms are less common than with statins; gout and tendon risks matter more here.", "BNF bempedoic acid", "Gout risk is not discussed."),
      ], ["bnfBempedoic", "ta694"]),
      decision("le5", "When would inclisiran or specialist referral fit?", ["followup", "intolerance"], [
        option("a", "If LDL stays at 2.6 mmol/L or more despite maximum tolerated therapy after a cardiovascular event, inclisiran (TA733) is an option; refer if FH is suspected or LDL is very high.", "best", "Correct. ORION-10/11 showed about 50% LDL reduction with twice-yearly injections after loading. TA733 threshold pending review.", "NICE TA733; ORION-10/11 doi:10.1056/NEJMoa1912387", "The next step is clear if targets are missed."),
        option("b", "Stop all oral lipid treatment once inclisiran starts.", "unsafe", "Inclisiran is added to maximum tolerated therapy, not used instead of it.", "NICE TA733", "LDL rises and protection is lost."),
        option("c", "Refer everyone above target to cardiology.", "acceptable", "Many people can be optimised in primary care. Refer when specialist options, FH or very high LDL warrant it.", "NHS England AAC lipid management summary", "Clinic capacity is used poorly."),
      ], ["ta733", "orion", "nhseLipids"]),
    ] },
];
export const lipidCases: PathwayCase[] = lipidCasesRaw.map((c) => ({ ...c, decisions: withDecisionSources("lipid", c.id, c.decisions) }));

for (const c of lipidCases) c.steps = [{ id: "gather", title: "Gather information" }, ...c.decisions.map((d, i) => ({ id: d.id, title: i === 0 ? "Interpret findings" : "Agree a plan", decisionId: d.id })), { id: "debrief", title: "Debrief" }];


/**
 * Patient dialogue (DRAFT, pending clinical review): the learner's question and the patient's answer in
 * their own words for the Ask, history and lifestyle requests. The clinical note (`finding`) still shows
 * underneath, so no information is lost. The Lipids topic itself is draft, so learners do not see this yet.
 */
export const lipidDialogue: Record<string, Record<string, [string, string]>> = {
 "lipids-cholesterol-high": {
  "concerns": [
   "What’s worrying you about the result?",
   "My brother’s just started a statin, so it’s been on my mind. I don’t get any chest pain or breathlessness, and my legs are fine when I walk. I’d rather not take tablets if I can avoid it."
  ],
  "family": [
   "Does anyone in the family have heart problems or high cholesterol?",
   "My brother’s 58 and he’s on a statin for his blood pressure and cholesterol. Nobody’s had a heart attack or a stroke young, not before sixty anyway. I’ve never heard of anything running in the family."
  ],
  "lifestyle": [
   "Can we talk about smoking, alcohol, food and exercise?",
   "I smoke about ten a day, and I’d honestly like to stop. I probably drink around eighteen units a week. I walk for twenty minutes, twice a week, and we have takeaways about three nights a week."
  ]
 },
 "lipids-starting-statin": {
  "preferences": [
   "What matters most to you in deciding?",
   "I want to know what it actually does for me, in numbers. One tablet a day is fine. But I’ve read online about muscle aches, and that worries me."
  ],
  "muscle": [
   "Any muscle aches, weakness or cramps at the moment?",
   "No, nothing like that. And I’ve never taken a statin before."
  ],
  "lifestyle": [
   "How have the lifestyle changes gone?",
   "I’m walking half an hour, five days a week. I stopped smoking five years ago, and I’ve switched to more of a Mediterranean diet."
  ]
 },
 "lipids-statin-intolerance": {
  "symptoms": [
   "Tell me about the muscle symptoms on atorvastatin.",
   "About three weeks into the atorvastatin, both my thighs and calves started aching. They didn’t feel weak, and my urine was a normal colour. It all settled within a couple of weeks of stopping."
  ],
  "context": [
   "Was anything else changing around that time?",
   "I’d just started a new exercise class that month, actually. And I’ve been tired and a bit low lately. I hardly get outside in the winter."
  ],
  "beliefs": [
   "What do you think about statins now?",
   "I’ve read that statins damage your muscles, so I expect the aches. But I’d try again if I knew I could stop safely."
  ]
 },
 "lipids-familial-hypercholesterolaemia": {
  "family": [
   "Tell me about your family’s health.",
   "My dad had a heart attack when he was 48. His sister has what she calls high cholesterol. My brother’s 35, and I’ve got two children, aged nine and twelve."
  ],
  "lifestyle": [
   "How about smoking, exercise and diet?",
   "I’ve never smoked. I cycle to work, and I think I eat pretty healthily already."
  ]
 },
 "lipids-hiv-interactions": {
  "concerns": [
   "How do you feel about adding a statin?",
   "I’m not keen on more tablets, to be honest. But I want to stay well, so I’d take one if the benefit is real."
  ],
  "lifestyle": [
   "Tell me about your lifestyle.",
   "I walk every day. I have about eight units a week, and I want to stay off the cigarettes."
  ]
 },
 "lipids-ezetimibe-bempedoic": {
  "adherence": [
   "How are you taking the rosuvastatin?",
   "Every Monday and Thursday, like I was told. I stick to the heart-healthy diet as well."
  ],
  "gout": [
   "Any gout, or problems with your tendons?",
   "I had one attack of gout, about five years ago. I don’t think anyone’s checked my urate since. My tendons have been fine."
  ],
  "lifestyle": [
   "How have things been since the heart attack?",
   "I haven’t smoked since the heart attack. I finished cardiac rehab, and I walk most days."
  ]
 }
};
for (const c of lipidCases) for (const a of c.actions) { const d = lipidDialogue[c.id]?.[a.id]; if (d) a.transcript = [{ who: "learner", text: d[0] }, { who: "patient", text: d[1] }]; }

export const getLipidCase = (id: string) => lipidCases.find((c) => c.id === id);
export const isLipidCase = (id: string) => lipidCases.some((c) => c.id === id);
