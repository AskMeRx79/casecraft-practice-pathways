import type { TopicId } from "./topics";
export interface AcademyResource { id:string; title:string; publisher:string; year:string; type:string; population:string; summary:string; applicability:string; limitations:string; cases:string[]; drugs:string[]; url:string; checked:string; reviewer:string; reviewDue:string; access:string; verification:string; alternateUrl?:string; topic?:TopicId; status?:"draft"|"approved" }
export const guidelineContext = "NICE NG136 is the primary UK adult hypertension pathway. Use NG133 in pregnancy and NG203 for CKD-specific context. Specialist statements and trial targets may differ: compare eligibility, measurement and benefit–harm; never silently conflate them.";
export const academyResources:AcademyResource[] = [
  {
    "id": "ng136",
    "title": "NICE NG136 recommendations",
    "publisher": "NICE",
    "year": "2026",
    "type": "Guideline",
    "population": "Adults, including type 2 diabetes",
    "summary": "Confirm diagnosis, assess risk and follow NICE stepwise treatment and setting-specific targets.",
    "applicability": "Primary UK adult pathway; healthy-living advice added 26 February 2026.",
    "limitations": "Use NG133 in pregnancy and NG203 for CKD-specific targets.",
    "cases": [
      "foundation",
      "first-prescription",
      "step-two",
      "severe-bp",
      "resistant-ckd"
    ],
    "drugs": [
      "ramipril",
      "amlodipine",
      "indapamide"
    ],
    "url": "https://www.nice.org.uk/guidance/ng136/chapter/recommendations",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "bihs-course",
    "title": "Guide to Effective Blood Pressure Management",
    "publisher": "BIHS",
    "year": "Undated; checked 2026",
    "type": "External course",
    "population": "Health professionals",
    "summary": "Specialist educational modules cover measurement, diagnosis and practical treatment.",
    "applicability": "Supporting learning alongside NICE. External course, not Flexylen accreditation.",
    "limitations": "May use specialist approaches; compare rather than conflate with NICE.",
    "cases": [
      "young-adult",
      "resistant-ckd"
    ],
    "drugs": [],
    "url": "https://bihs.org.uk/education/hypertension_e-learning.aspx",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "devices",
    "title": "Validated BP monitor guidance",
    "publisher": "BIHS",
    "year": "Living resource",
    "type": "Device guidance",
    "population": "Clinic and home BP users",
    "summary": "Choose validated devices and appropriate cuffs; check the current device list.",
    "applicability": "Supports reliable clinic, ABPM and HBPM interpretation.",
    "limitations": "Validation is model-specific; it does not guarantee correct technique.",
    "cases": [
      "foundation",
      "intermediate"
    ],
    "drugs": [],
    "url": "https://bihs.org.uk/blood_pressure_technology/bp_monitor_validations.aspx",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "ace-monitor",
    "title": "ACE inhibitor and ARB monitoring",
    "publisher": "NHS SPS",
    "year": "2026",
    "type": "Monitoring guidance",
    "population": "ACEi/ARB-treated adults",
    "summary": "Baseline renal function, potassium and sodium; hypertension labs at 1\u20132 weeks, or within 7 days with additional risk factors; BP within 1 month.",
    "applicability": "Use indication-specific abnormal-result guidance and early review after changes.",
    "limitations": "Thresholds differ by indication and clinical context. Last updated 12 August 2026.",
    "cases": [
      "ace-renal",
      "complex",
      "albuminuric-ckd"
    ],
    "drugs": [
      "ramipril",
      "spironolactone"
    ],
    "url": "https://sps.nhs.uk/monitorings/ace-inhibitors-and-angiotensin-ii-receptor-blockers-monitoring/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "ckd",
    "title": "NICE NG203 CKD recommendations",
    "publisher": "NICE",
    "year": "2021",
    "type": "Guideline",
    "population": "People with CKD",
    "summary": "Interpret ACR alongside renal function, individualise BP targets and monitor renin\u2013angiotensin drugs.",
    "applicability": "ACR below 70: clinic <140/90 (systolic 120\u2013139); ACR \u226570: <130/80 (systolic 120\u2013129).",
    "limitations": "Albuminuria, diabetes, tolerability and progression modify treatment; do not transfer targets indiscriminately.",
    "cases": [
      "albuminuric-ckd",
      "resistant-ckd"
    ],
    "drugs": [
      "ramipril"
    ],
    "url": "https://www.nice.org.uk/guidance/ng203/chapter/Recommendations",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "pregnancy",
    "title": "NICE NG133 hypertension in pregnancy",
    "publisher": "NICE",
    "year": "2023",
    "type": "Guideline",
    "population": "Pregnancy, planning pregnancy and postpartum",
    "summary": "Assess pre-eclampsia and involve obstetrics; stop ACEi/ARB when pregnancy is notified and offer suitable alternatives.",
    "applicability": "Labetalol, nifedipine or methyldopa depend on suitability and preference; use obstetric pathway.",
    "limitations": "Not the routine NG136 adult pathway; specialist dosing and maternal/fetal monitoring.",
    "cases": [
      "pregnancy-planning",
      "pregnancy-26"
    ],
    "drugs": [
      "ramipril"
    ],
    "url": "https://www.nice.org.uk/guidance/ng133/chapter/Recommendations",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "referral",
    "title": "Adult hypertension referral pathway",
    "publisher": "BIHS / Journal of Human Hypertension",
    "year": "2024",
    "type": "Position statement",
    "population": "Adults requiring hypertension specialist review",
    "summary": "Refer with out-of-office BP, medicines, adherence and investigation context.",
    "applicability": "Useful for younger adults, complexity and suspected secondary hypertension.",
    "limitations": "Specialist guidance supports but does not silently replace NICE. Published 9 January 2024.",
    "cases": [
      "young-adult",
      "severe-bp",
      "resistant-ckd"
    ],
    "drugs": [],
    "url": "https://www.nature.com/articles/s41371-023-00882-2",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "resistant",
    "title": "Resistant hypertension position statement",
    "publisher": "BIHS / Journal of Human Hypertension",
    "year": "2024",
    "type": "Position statement",
    "population": "Apparent or confirmed resistant hypertension",
    "summary": "Exclude pseudo-resistance, confirm adherence and BP, investigate secondary causes before further treatment.",
    "applicability": "Specialist approach to true resistance and multidisciplinary review.",
    "limitations": "Drug eligibility and renal/potassium safety remain patient-specific.",
    "cases": [
      "complex",
      "resistant-ckd"
    ],
    "drugs": [
      "spironolactone",
      "doxazosin",
      "bisoprolol"
    ],
    "url": "https://www.nature.com/articles/s41371-024-00983-6",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "pathway2",
    "title": "PATHWAY-2 trial",
    "publisher": "Lancet",
    "year": "2015",
    "type": "Randomised crossover trial",
    "population": "335 adults aged 18\u201379 with resistant hypertension on three drugs",
    "summary": "Spironolactone lowered home systolic BP 8.70 mmHg more than placebo; 6/285 exposed participants had K >6.0 once.",
    "applicability": "Supports eligible fourth-line use, not automatic escalation in CKD/high potassium.",
    "limitations": "Short treatment periods and a BP surrogate; full-text destination could not be fetched, indexed abstract verified.",
    "cases": [
      "complex",
      "resistant-ckd"
    ],
    "drugs": [
      "spironolactone",
      "doxazosin",
      "bisoprolol"
    ],
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/pmid/26414968/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Requested full-text fetch unavailable; PubMed abstract verified",
    "verification": "Abstract verified",
    "alternateUrl": "https://pubmed.ncbi.nlm.nih.gov/26414968/"
  },
  {
    "id": "sprint",
    "title": "SPRINT trial",
    "publisher": "NEJM",
    "year": "2015",
    "type": "Randomised trial",
    "population": "9,361 high-CV-risk adults without diabetes",
    "summary": "Intensive versus standard SBP strategy: primary events 1.65% vs 2.19% per year, HR 0.75; more hypotension, electrolyte and AKI events.",
    "applicability": "Appraise measurement method, eligibility and benefit\u2013harm before applying a target.",
    "limitations": "Excluded diabetes and prior stroke; early stopping and trial measurement limit generalisation. Not a replacement for NICE.",
    "cases": [
      "albuminuric-ckd",
      "frailty",
      "complex"
    ],
    "drugs": [],
    "url": "https://www.nejm.org/doi/full/10.1056/nejmoa1511939",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "optimise",
    "title": "OPTIMISE trial",
    "publisher": "JAMA",
    "year": "2020",
    "type": "Randomised non-inferiority trial",
    "population": "569 adults \u226580, SBP <150, \u22652 BP drugs, selected by primary care clinicians",
    "summary": "At 12 weeks, SBP <150 in 86.4% with one-drug reduction vs 87.7% usual care; adjusted RR 0.98. SBP was 3.4 mmHg higher after reduction.",
    "applicability": "Supports carefully selected, monitored deprescribing discussions.",
    "limitations": "Short follow-up; clinician selection; not proof that withdrawal is safe for every frail resident or long-term CV outcomes.",
    "cases": [
      "advanced",
      "frailty",
      "carehome-dysphagia"
    ],
    "drugs": [
      "indapamide"
    ],
    "url": "https://jamanetwork.com/journals/jama/fullarticle/2766421",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "gov-supply",
    "title": "Medicine supply management",
    "publisher": "DHSC / GOV.UK",
    "year": "Living resource",
    "type": "Supply guidance",
    "population": "Medicine supply services",
    "summary": "Understand national supply management, notifications and legal shortage mechanisms.",
    "applicability": "No current real shortage is asserted. Verify dated official notices.",
    "limitations": "National vs local shortages and SSP applicability must be distinguished.",
    "cases": [
      "supply-shortage"
    ],
    "drugs": [],
    "url": "https://www.gov.uk/guidance/medicine-supply-management",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "mst",
    "title": "Medicines Supply Tool",
    "publisher": "NHS SPS",
    "year": "Living resource",
    "type": "Authenticated tool",
    "population": "Authorised health professionals",
    "summary": "Official supply intelligence requires access to the tool.",
    "applicability": "Login destination verified; no authenticated integration in Flexylen.",
    "limitations": "No live stock or notice content retrieved.",
    "cases": [
      "supply-shortage"
    ],
    "drugs": [],
    "url": "https://www.sps.nhs.uk/home/tools/medicines-supply-tool/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Authenticated access required; login page verified",
    "verification": "Login destination checked"
  },
  {
    "id": "shortage-info",
    "title": "Medicines shortages leaflets and posters",
    "publisher": "NHS SPS",
    "year": "Living resource",
    "type": "Patient information",
    "population": "Patients and pharmacy teams",
    "summary": "Support clear patient communication when supply is disrupted.",
    "applicability": "Use with a verified continuity plan, not a substitution authority.",
    "limitations": "Information does not authorise any medicine switch.",
    "cases": [
      "supply-shortage"
    ],
    "drugs": [],
    "url": "https://sps.nhs.uk/articles/medicines-shortages-leaflets-and-posters/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "nhse-supply",
    "title": "Systems for managing medicines supply issues in England",
    "publisher": "NHS England",
    "year": "Living resource",
    "type": "Supply guidance",
    "population": "Prescribing and dispensing teams",
    "summary": "Use national and local processes for proportionate supply escalation.",
    "applicability": "Check source, product, alternatives and responsibilities.",
    "limitations": "Supply data and authorised actions require current verification.",
    "cases": [
      "supply-shortage"
    ],
    "drugs": [],
    "url": "https://www.england.nhs.uk/long-read/a-guide-to-the-systems-and-processes-for-managing-medicines-supply-issues-in-england/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "formulations",
    "title": "Choosing formulations in swallowing difficulties",
    "publisher": "NHS SPS",
    "year": "Living resource",
    "type": "Administration guidance",
    "population": "Adults with swallowing difficulties",
    "summary": "Assess swallowing and SALT advice before choosing tablets, liquids or food mixing.",
    "applicability": "Thin liquids are not automatically safer; licensed suitable options first.",
    "limitations": "Individual swallow assessment and product evidence are essential.",
    "cases": [
      "carehome-dysphagia"
    ],
    "drugs": [],
    "url": "https://sps.nhs.uk/articles/choosing-medicines-formulations-in-swallowing-difficulties/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "crushing",
    "title": "Checking if tablets can be crushed or capsules opened",
    "publisher": "NHS SPS",
    "year": "Living resource",
    "type": "Administration guidance",
    "population": "Prescribers and medicine administrators",
    "summary": "Check brand-specific SmPC and restrictions, especially modified-release products.",
    "applicability": "Do not crush modified-release tablets without product-specific support.",
    "limitations": "Off-label handling requires prescriber directions and documentation.",
    "cases": [
      "carehome-dysphagia"
    ],
    "drugs": [],
    "url": "https://sps.nhs.uk/articles/checking-if-tablets-can-be-crushed-or-capsules-opened/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "swallowing",
    "title": "Medicines suitable for adults with swallowing difficulties",
    "publisher": "NHS SPS",
    "year": "Living resource",
    "type": "Administration guidance",
    "population": "Adults with dysphagia",
    "summary": "Use swallowing assessment and appropriate formulation resources.",
    "applicability": "Coordinate pharmacy, prescriber and SALT input.",
    "limitations": "A formulation name alone does not establish safe administration.",
    "cases": [
      "carehome-dysphagia"
    ],
    "drugs": [],
    "url": "https://sps.nhs.uk/articles/medicines-suitable-for-adults-with-swallowing-difficulties/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "covert",
    "title": "Covert administration: legal issues",
    "publisher": "NHS SPS",
    "year": "Living resource",
    "type": "Legal / administration guidance",
    "population": "People who may lack capacity",
    "summary": "Covert administration is a separate lawful capacity/best-interests process, not ordinary consensual mixing.",
    "applicability": "Assess consent, capacity and decision-specific legal requirements.",
    "limitations": "Do not infer lack of capacity from stroke or dysphagia.",
    "cases": [
      "carehome-dysphagia"
    ],
    "drugs": [],
    "url": "https://sps.nhs.uk/articles/covert-administration-of-medicines-legal-issues/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "care-home",
    "title": "NICE SC1 managing medicines in care homes",
    "publisher": "NICE",
    "year": "2014",
    "type": "Care-home guideline",
    "population": "Care-home residents and staff",
    "summary": "Use clear prescribing records, MAR instructions, consent and a documented care plan.",
    "applicability": "Document administration, monitoring and staff responsibilities.",
    "limitations": "Use current legal framework and local governance for covert decisions.",
    "cases": [
      "carehome-dysphagia"
    ],
    "drugs": [],
    "url": "https://www.nice.org.uk/guidance/sc1/chapter/recommendations",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Page content checked; access may change",
    "verification": "Destination and content checked"
  },
  {
    "id": "jhh",
    "title": "Journal of Human Hypertension",
    "publisher": "Springer Nature",
    "year": "Ongoing journal",
    "type": "Journal discovery",
    "population": "Journal readership",
    "summary": "Browse current journal articles; this is a journal destination, not an individual paper.",
    "applicability": "Online discovery only; select and appraise individual articles.",
    "limitations": "Mixed access/subscription content; no blanket open-access claim.",
    "cases": [],
    "drugs": [],
    "url": "https://www.nature.com/jhh/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Journal homepage verified; article access varies",
    "verification": "Destination and content checked"
  },
  {
    "id": "aha",
    "title": "Hypertension",
    "publisher": "American Heart Association",
    "year": "Ongoing journal",
    "type": "Journal discovery",
    "population": "Journal readership",
    "summary": "Browse current journal articles; this is a journal destination, not an individual paper.",
    "applicability": "Online discovery only; select and appraise individual articles.",
    "limitations": "Mixed access/subscription content; no blanket open-access claim.",
    "cases": [],
    "drugs": [],
    "url": "https://www.ahajournals.org/journal/hyp",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Journal homepage verified; article access varies",
    "verification": "Destination and content checked"
  },
  {
    "id": "bmj",
    "title": "The BMJ",
    "publisher": "BMJ",
    "year": "Ongoing journal",
    "type": "Journal discovery",
    "population": "Journal readership",
    "summary": "Browse current journal articles; this is a journal destination, not an individual paper.",
    "applicability": "Online discovery only; select and appraise individual articles.",
    "limitations": "Mixed access/subscription content; no blanket open-access claim.",
    "cases": [],
    "drugs": [],
    "url": "https://www.bmj.com/",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Journal homepage verified; article access varies",
    "verification": "Destination and content checked"
  },
  {
    "id": "bjcp",
    "title": "British Journal of Clinical Pharmacology",
    "publisher": "British Pharmacological Society / Wiley",
    "year": "Ongoing journal",
    "type": "Journal discovery",
    "population": "Journal readership",
    "summary": "Browse current journal articles; this is a journal destination, not an individual paper.",
    "applicability": "Online discovery only; select and appraise individual articles.",
    "limitations": "Mixed access/subscription content; no blanket open-access claim.",
    "cases": [],
    "drugs": [],
    "url": "https://bpspubs.onlinelibrary.wiley.com/journal/13652125",
    "checked": "2026-11-14",
    "reviewer": "Unassigned \u2014 educator clinical review pending",
    "reviewDue": "2027-02-14",
    "access": "Journal homepage verified; article access varies",
    "verification": "Destination and content checked"
  }
];
