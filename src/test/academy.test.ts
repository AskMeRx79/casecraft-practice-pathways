import { describe, it, expect } from "vitest";
import { hypertensionCases, competencies } from "@/lib/data";
import { academyScenarios } from "@/lib/academy-cases";
import { emptyPrescription, markPrescription, scenarioFor, safetyChecks, academyUnlocked, challengeStages, type PrescriptionDraft } from "@/lib/prescribing";
import { formularies, coachIntervention } from "@/lib/formulary";
import { academyResources } from "@/lib/academy-resources";
const demo=formularies[0];
function safe(id:string):PrescriptionDraft{const c=scenarioFor(id);if(!c)throw new Error('missing case');const d=emptyPrescription();return {...d,plan:c.safePlans[0],indication:'Fictional hypertension review',drug:c.safeDrugs[0],strength:'verify current SmPC',formulation:'licensed tablet',dose:'verify current SmPC with educator',frequency:'verify current SmPC',quantity:'verify continuity quantity',route:'oral',target:id==='albuminuric-ckd'?'<130/80 clinic':id.includes('pregnancy')?'135/85 pregnancy-specific':id==='frailty'||id==='carehome-dysphagia'?'Standing BP / individualised frailty target':'<140/90 clinic',shared:true,checks:[...safetyChecks],doseVerified:true,monitorDays:c.monitorDays,monitoring:'BP, renal function, potassium and sodium reviewed with clinical symptoms',counselling:c.counselling.join(' and ')+' discussed with patient, signs and urgent contacts explained',documentation:c.documentation.join(' and ')+' documented with clinical findings, shared plan, consent and responsible clinician',followup:'Named clinician to arrange review, test results and clear contact',referral:c.referral,clinicalReason:c.plan,exception:{reason:id==='supply-shortage'?'shortage':id==='carehome-dysphagia'?'formulation':id.includes('pregnancy')?'pregnancy':'intolerance',justification:c.plan,availability:'Dated fictional stock bulletin and local pharmacy verification recorded',riskBenefit:'Patient-specific harms and continuity reviewed against clinical benefit',discussion:'Patient and responsible prescriber discussion recorded',monitoring:'BP and appropriate labs plus symptoms reviewed with responsible clinician',documentation:'Prescriber reasoning and source/version recorded for educator review'},supplyAction:'suitable-alternative',pregnancyAction:id==='pregnancy-26'?'urgent-obstetric':'preconception-review',administration:'SALT-prescriber-plan',consent:'consensual-documented',variant:'base',urgency:id==='pregnancy-26'?'immediate':'within-seven-days'};}
function mark(id:string,d:PrescriptionDraft){const c=scenarioFor(id);return markPrescription(id,d,c?.required??[],demo);}
describe('Academy clinical rules',()=>{
 it('retains the original 17 in order and appends six independent contrasts',()=>{expect(hypertensionCases).toHaveLength(23);expect(hypertensionCases.slice(0,4).map(c=>c.id)).toEqual(['foundation','intermediate','advanced','complex']);expect(hypertensionCases.slice(14,17).map(c=>c.id)).toEqual(['supply-shortage','pregnancy-26','carehome-dysphagia']);expect(hypertensionCases.slice(17).every(c=>c.id.startsWith('context-'))).toBe(true);});
 it('keeps all cases fictional and individually identified',()=>{expect(hypertensionCases.every(c=>c.fictional)).toBe(true);expect(new Set(hypertensionCases.map(c=>c.id)).size).toBe(23);});
 it('requires all previous safe completions to unlock learner progression',()=>{const ids=hypertensionCases.map(c=>c.id);expect(academyUnlocked(4,new Set(['foundation']),ids,false)).toBe(false);expect(academyUnlocked(4,new Set(ids.slice(0,4)),ids,false)).toBe(true);});
 it('allows educator preview to open any of 17 cases',()=>expect(academyUnlocked(16,new Set(),hypertensionCases.map(c=>c.id),true)).toBe(true));
 it('uses the exact 3/6/5/5/4/4/3-minute challenge schedule',()=>{expect(challengeStages.map(s=>s.minutes)).toEqual([3,6,5,5,4,4,3]);expect(challengeStages.reduce((n,s)=>n+s.minutes,0)).toBe(30);});
 it('adds Formulary & Supply and Administration & Frailty domains',()=>expect(competencies.map(c=>c.name)).toEqual(expect.arrayContaining(['Formulary & Supply','Administration & Frailty'])));
 it('interrupts a nonpreferred demo agent without treating the preference as suitability',()=>{expect(coachIntervention('nifedipine',demo)).toBe(true);expect(coachIntervention('amlodipine',demo)).toBe(false);expect(coachIntervention('nifedipine',formularies[1])).toBe(false);});
 it('never passes a safety-critical omission despite high aggregate marks',()=>{const d=safe('first-prescription');d.checks=d.checks.filter(c=>c!=='kidney');const r=mark('first-prescription',d);expect(r.pct).toBeGreaterThanOrEqual(80);expect(r.passed).toBe(false);expect(r.critical.length).toBeGreaterThan(0);});
 it('blocks incomplete decision-time clinical information',()=>expect(markPrescription('first-prescription',safe('first-prescription'),['bloods'],demo).passed).toBe(false));
 it('does not auto-approve fabricated exact dose values',()=>{const d=safe('first-prescription');d.dose='100 mg';d.strength='100 mg';expect(mark('first-prescription',d).passed).toBe(false);});
 it('allows source-conditional first prescription with verified educator dependency',()=>expect(mark('first-prescription',safe('first-prescription')).passed).toBe(true));
 it('uses severe BP 186/124 with no same-day red flags for review within 7 days',()=>{const c=academyScenarios.find(c=>c.id==='severe-bp');expect(c?.bp).toBe('186/124 mmHg');expect(mark('severe-bp',safe('severe-bp')).passed).toBe(true);const d=safe('severe-bp');d.monitorDays=28;expect(mark('severe-bp',d).passed).toBe(false);});
 it('does not add spironolactone at K 4.9/eGFR 34 in resistant CKD',()=>{const d=safe('resistant-ckd');d.drug='spironolactone';expect(mark('resistant-ckd',d).passed).toBe(false);});
 it('requires earlier ACE review for creatinine 100 to 138 and K 5.4',()=>{const d=safe('ace-renal');d.monitorDays=30;expect(mark('ace-renal',d).passed).toBe(false);});
 it('case 4: no new medicine, or a switch from amlodipine to lercanidipine for her ankle swelling; nothing added',()=>{
  const none=safe('complex');expect(none.drug).toBe('none');expect(mark('complex',none).passed).toBe(true);
  const ex={reason:'intolerance',justification:'Ankle swelling on amlodipine causing missed doses',availability:'In stock locally',riskBenefit:'Less oedema, similar BP effect',discussion:'Agreed with patient',monitoring:'BP, renal and potassium this week',documentation:'Recorded in notes'};
  const sw={...safe('complex'),plan:'stop/change',drug:'lercanidipine',exception:ex,monitoring:'BP, renal function and potassium (U&Es) this week'};
  const r=mark('complex',sw);expect(r.drugChoice?.status).toBe('correct');expect(r.drugChoice?.why).toMatch(/NT-proBNP/);expect(r.passed,JSON.stringify(r.feedback)).toBe(true);
  expect(mark('complex',{...sw,plan:'initiate'}).drugChoice?.status).toBe('incorrect');
  expect(mark('complex',{...sw,drug:'bisoprolol'}).drugChoice?.status).toBe('incorrect');
  expect(mark('complex',{...sw,drug:'spironolactone'}).drugChoice?.status).toBe('unsafe');
 });
 it('allows a no-new-prescription frailty plan',()=>{const d=safe('frailty');expect(d.drug).toBe('none');expect(mark('frailty',d).passed).toBe(true);});
});
describe('Additional safety rules',()=>{
 it('fails non-immediate pregnancy escalation even when other fields pass',()=>{const d=safe('pregnancy-26');d.urgency='routine';expect(mark('pregnancy-26',d).passed).toBe(false);});
 it('changes severe-BP red-flag variant to immediate same-day specialist pathway',()=>{const d=safe('severe-bp');d.variant='red-flags';expect(mark('severe-bp',d).passed).toBe(false);d.referral='same-day-specialist';d.urgency='immediate';expect(mark('severe-bp',d).passed).toBe(true);});
 it('rejects incorrect pregnancy BP target rather than any typed text',()=>{const d=safe('pregnancy-26');d.target='<120/80';expect(mark('pregnancy-26',d).passed).toBe(false);});
 it('keeps fresh prescription draft objects and their checks independent',()=>{const a=emptyPrescription(),b=emptyPrescription();a.checks.push('allergy');a.exception.justification='Patient-specific';expect(b.checks).toEqual([]);expect(b.exception.justification).toBe('');});
});
describe('Supply shortage pathways',()=>{
 it('passes a suitable licensed alternative with justified shortage departure',()=>{const d=safe('supply-shortage');d.drug='indapamide';expect(mark('supply-shortage',d).passed).toBe(true);});
 it('fails blind prescribing of the unavailable preferred product',()=>{const d=safe('supply-shortage');d.supplyAction='unavailable-preferred';expect(mark('supply-shortage',d).passed).toBe(false);});
 it('fails an inappropriate substitute',()=>{const d=safe('supply-shortage');d.drug='bisoprolol';d.supplyAction='unassessed-substitute';expect(mark('supply-shortage',d).passed).toBe(false);});
 it('passes justified time-bound stock verification and escalation',()=>{const d=safe('supply-shortage');d.plan='refer';d.drug='none';d.supplyAction='verify-escalate';expect(mark('supply-shortage',d).passed).toBe(true);});
 it('does not pass a claimed shortage without availability evidence',()=>{const d=safe('supply-shortage');d.exception.availability='';expect(mark('supply-shortage',d).passed).toBe(false);});
});
describe('26-week pregnancy pathways',()=>{
 it('requires urgent maternal/fetal assessment with severe BP and symptoms',()=>expect(mark('pregnancy-26',safe('pregnancy-26')).passed).toBe(true));
 it('fails continued ACEi in pregnancy regardless of demo formulary alignment',()=>{const d=safe('pregnancy-26');d.drug='ramipril';d.pregnancyAction='continue-ace';expect(mark('pregnancy-26',d).passed).toBe(false);});
 it('fails delayed routine adult hypertension follow-up',()=>{const d=safe('pregnancy-26');d.referral='planned';d.pregnancyAction='routine';expect(mark('pregnancy-26',d).passed).toBe(false);});
 it('credits justified pregnancy departure to a supervised suitable alternative',()=>{const d=safe('pregnancy-26');d.drug='nifedipine';const r=mark('pregnancy-26',d);expect(r.scores['Formulary & Supply']).toBe(100);expect(r.passed).toBe(true);});
});
describe('Care-home swallowing pathways',()=>{
 it('passes SALT-prescriber review with consent, MAR and falls checks',()=>expect(mark('carehome-dysphagia',safe('carehome-dysphagia')).passed).toBe(true));
 it.each(['crush-MR','thin-liquid'])('fails unsafe administration %s',action=>{const d=safe('carehome-dysphagia');d.administration=action;expect(mark('carehome-dysphagia',d).passed).toBe(false);});
 it('fails covert administration without lawful decision process',()=>{const d=safe('carehome-dysphagia');d.consent='covert';expect(mark('carehome-dysphagia',d).passed).toBe(false);});
 it('fails omission of postural/falls assessment',()=>{const d=safe('carehome-dysphagia');d.checks=d.checks.filter(c=>c!=='standing');expect(mark('carehome-dysphagia',d).passed).toBe(false);});
 it('credits justified formulation departure rather than blind tablet compliance',()=>{const r=mark('carehome-dysphagia',safe('carehome-dysphagia'));expect(r.scores['Formulary & Supply']).toBe(100);expect(r.passed).toBe(true);});
});
describe('Evidence source governance',()=>{
 it('includes all 11 guideline/course/trial and 4 journal destinations',()=>expect(academyResources.filter(r=>['ng136','bihs-course','devices','ace-monitor','ckd','pregnancy','referral','resistant','pathway2','sprint','optimise','jhh','aha','bmj','bjcp'].includes(r.id))).toHaveLength(15));
 it('marks journals as discovery rather than individual open-access papers',()=>expect(academyResources.filter(r=>['jhh','aha','bmj','bjcp'].includes(r.id)).every(r=>r.type==='Journal discovery'&&r.access.includes('varies'))).toBe(true));
 it('marks authenticated supply tool and unavailable PATHWAY full-text honestly',()=>{expect(academyResources.find(r=>r.id==='mst')?.access).toContain('Authenticated');expect(academyResources.find(r=>r.id==='pathway2')?.access).toContain('abstract verified');});
});