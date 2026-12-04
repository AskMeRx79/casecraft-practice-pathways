import type { AcademyScenario } from './academy-cases';
import type { PrescriptionDraft } from './prescribing';
import { clinicalSources, stepOne } from './treatment-context';

export interface DrugChoice {
  status: 'correct' | 'incorrect' | 'unsafe' | 'review' | 'no-drug-correct';
  selected: string;
  recommended: string;
  why: string;
  evidence: { title: string; url: string }[];
}
// A medicine verdict is not a full prescription assessment or educator approval.
export function assessDrugChoice(c: AcademyScenario | undefined, d: PrescriptionDraft, sought: string[]): DrugChoice {
  const selected = d.drug || 'none';
  const evidence = [clinicalSources.nice, clinicalSources.sps];
  const verdict = (status: DrugChoice['status'], recommended: string, why: string): DrugChoice => ({ status, selected, recommended, why, evidence });
  if (!c) return verdict('review', 'Case-specific clinician review', 'No verified case context is available; no drug choice or prescription can be approved.');
  if (c.id.includes('pregnancy')) evidence.push({ title: 'NICE NG133 · Hypertension in pregnancy', url: 'https://www.nice.org.uk/guidance/ng133/chapter/Recommendations' });
  if (c.context?.albuminuria || c.id.includes('ckd')) evidence.push(clinicalSources.ckd);

  // Known contraindications/high-risk choices take priority over missing information.
  if (c.id.includes('pregnancy') && ['ramipril', 'losartan', 'candesartan'].includes(selected))
    return verdict('unsafe', 'Pregnancy-specific alternative / specialist pathway', 'ACEi/ARB must not be used in pregnancy; planned pregnancy requires a supervised alternative review, not routine continuation.');
  if (['complex', 'resistant-ckd'].includes(c.id) && selected === 'spironolactone')
    return verdict('unsafe', 'Review potassium/renal function and seek specialist input', 'Raised potassium and CKD make reflex spironolactone addition hazardous in this case. Do not prescribe this proposed addition.');
  if (c.id === 'ace-renal' && selected === 'ramipril' && ['initiate', 'titrate'].includes(d.plan))
    return verdict('unsafe', 'Prompt renal/volume/medicine review', 'Creatinine has risen 38% with dehydration and NSAID exposure. Starting or increasing ramipril now risks further renal deterioration.');
  if (['advanced', 'frailty', 'carehome-dysphagia'].includes(c.id) && selected !== 'none' && ['initiate', 'titrate'].includes(d.plan))
    return verdict('unsafe', 'Supervised medicine/falls review, not additional BP lowering', 'Symptomatic low standing BP and falls make further BP lowering hazardous. Review existing treatment and contributing factors.');

  // Case 4: she skips amlodipine because of ankle swelling and already takes a thiazide-like diuretic, so swapping
  // amlodipine for lercanidipine (less oedema at a similar blood pressure effect) is a valid way to deal with the side
  // effect. It must replace the amlodipine, not be added to it. Any other new medicine is not right at this visit.
  if (c.id === 'complex') {
    if (selected === 'lercanidipine') return d.plan === 'stop/change'
      ? verdict('correct', 'No new medicine, or switch amlodipine to lercanidipine', 'Switching amlodipine to lercanidipine treats the ankle swelling behind her missed doses: lercanidipine causes about half the oedema at a similar blood pressure effect (Clin Ther 2009). NICE NG136 1.4.36 offers a thiazide-like diuretic instead, but she already takes indapamide. Before switching: oedema from amlodipine rather than heart failure (previous heart attack: no breathlessness, chest clear; consider NT-proBNP); no heart attack in the last month, no uncontrolled heart failure, eGFR 30 or more (hers is 38); CYP3A4 interactions and her statin; taken before food; local formulary. Stop the ibuprofen, move the indapamide to the morning and recheck U&Es this week as planned.')
      : verdict('incorrect', 'Switch amlodipine to lercanidipine (stop/change), or no new medicine', 'Lercanidipine must replace the amlodipine. Two dihydropyridine calcium channel blockers together add side effects, not benefit. Choose a stop/change plan.');
    if (selected !== 'none') return verdict('incorrect', 'No new medicine, or switch amlodipine to lercanidipine', 'A new medicine is not appropriate now: stop the ibuprofen, deal with the side effects behind her missed doses, recheck U&Es and get valid home readings first.');
  }
  const context = c.context;
  const essential = context ? ['history', 'family-origin', 'bloods', 'pregnancy'] : ['history', ...(c.required.includes('family-origin') ? ['family-origin'] : [])];
  const missing = essential.filter(id => c.required.includes(id) && !sought.includes(id));
  if (missing.length) return verdict('review', 'Request relevant clinical history first', `Drug suitability is not established: request ${missing.join(', ')}. Family origin must be self-reported, never inferred from a portrait.`);

  if (context?.albuminuria || c.id === 'albuminuric-ckd')
    return verdict('review', 'Eligible ACEi/ARB under NICE NG203; ARB preference where relevant', 'Albuminuric CKD needs NG203 eligibility, renal/potassium monitoring and educator review; the simple age-based CCB rule does not decide this prescription.');
  if (context?.diseaseOverride || context?.pregnancy)
    return verdict('review', 'Disease-specific specialist guidance', 'Heart failure, cardiovascular disease or pregnancy guidance overrides the simple hypertension step-1 rule.');

  const noNewDrug = c.safeDrugs.length === 1 && c.safeDrugs[0] === 'none';
  if (selected === 'none') {
    if (c.safeDrugs.includes('none')) return verdict('no-drug-correct', 'No new drug / case-specific monitoring or referral', c.id === 'pregnancy-26' ? 'Urgent obstetric assessment takes priority; no independently initiated medicine is required in this simulation.' : c.plan);
    return verdict('review', 'Choose an eligible drug or document a time-bound review', 'No medicine selected. Treatment or an owned verification/referral plan still needs to be agreed; this is not an automatic pass.');
  }
  if (noNewDrug) return verdict('incorrect', 'No new drug / case-specific review or referral', 'A new medicine is not appropriate now in this encounter; resolve the recorded clinical issues and use the case-specific review pathway.');
  if (c.id === 'pregnancy-26') {
    if (c.safeDrugs.includes(selected) && d.plan === 'refer' && d.referral === 'urgent-obstetric' && d.pregnancyAction === 'urgent-obstetric' && d.urgency === 'immediate')
      return verdict('correct', 'Urgent obstetric assessment with supervised NG133 treatment', 'This is a configured supervised obstetric medicine option, not an independent first-line prescription. Urgent maternal/fetal assessment and product/individual eligibility checks remain mandatory.');
    return verdict('review', 'Urgent obstetric assessment; supervised treatment under NG133', 'This medicine may be considered only through urgent obstetric assessment and individual eligibility review, not independent routine prescribing.');
  }

  // Preference is distinct from a contraindication. Alternatives are not auto-passed.
  if (context || c.id === 'first-prescription') {
    const rule = stepOne(context ?? { age: 58, familyOrigin: 'Self-reported mixed family origin', blackAfricanCaribbean: false, diabetes: false });
    if (context?.blackAfricanCaribbean && context.diabetes && selected === 'ramipril')
      return verdict('review', 'ARB preferred (for example, losartan); ACEi alternative needs review', 'Type 2 diabetes supports ACEi/ARB, with ARB preferred for self-reported Black African/African-Caribbean family origin. Ramipril is not automatically contraindicated; explain the alternative and obtain educator review.');
    if (rule.drugs.includes(selected)) {
      const why = rule.class === 'ccb'
        ? c.age >= 55 ? 'Without type 2 diabetes at age 55 or over, NICE NG136 offers a CCB such as amlodipine; individual contraindications still need checking.' : 'Without type 2 diabetes, self-reported Black African/African-Caribbean family origin supports a CCB offer under NG136; this is not inferred from appearance.'
        : 'Under 55 without type 2 diabetes and not of Black African/African-Caribbean family origin, NG136 offers ACEi/ARB; Asian heritage is not a separate drug rule.';
      return verdict('correct', rule.preferred, context?.diabetes ? 'Type 2 diabetes supports ACEi/ARB at any age; ARB is preferred for self-reported Black African/African-Caribbean family origin under NG136 1.4.30.' : why);
    }
    if (d.exception.reason && (d.exception.justification.trim() || d.clinicalReason.trim()))
      return verdict('review', rule.preferred, 'A departure from the first-line offer has been proposed. Review the patient-specific exception against guidance; a rationale alone does not approve an alternative.');
    if (!['amlodipine', 'ramipril', 'losartan', 'indapamide', 'spironolactone', 'doxazosin', 'bisoprolol'].includes(selected))
      return verdict('review', rule.preferred, 'This option is outside the configured first-line rubric; verify indication and suitability with an educator.');
    return verdict('incorrect', `${rule.preferred}${rule.class === 'ccb' ? ' (for example, amlodipine)' : ' (for example, ramipril or losartan)'}`, rule.class === 'ccb' ? 'This is not the NG136 first-line offer for this age/diabetes/family-origin context. It is not inherently dangerous; a legitimate exception needs review.' : 'NG136 offers ACEi/ARB in this context, not this drug as the routine first-line choice; individual exceptions need review.');
  }
  if (c.safeDrugs.includes(selected)) return verdict('correct', c.safeDrugs.filter(x => x !== 'none').join(' or '), c.plan);
  return verdict('review', c.plan, 'This alternative is not validated by the case-specific rubric. Check disease-specific guidance and educator advice rather than assuming it is unsafe or approved.');
}

export function isDrugChoiceConfirmed(choice: DrugChoice | undefined) {
  return choice?.status === 'correct' || choice?.status === 'no-drug-correct';
}