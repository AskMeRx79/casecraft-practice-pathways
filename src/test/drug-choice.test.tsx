import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { assessDrugChoice } from '@/lib/drug-choice';
import { scenarioFor, markPrescription, emptyPrescription, safetyChecks, type PrescribingAttempt } from '@/lib/prescribing';
import { formularies } from '@/lib/formulary';
import { PrescribingDebrief } from '@/components/PrescribingDebrief';
afterEach(cleanup);
const facts=(id:string)=>scenarioFor(id)?.required??[];
const choice=(id:string,drug:string,sought=facts(id))=>assessDrugChoice(scenarioFor(id),{...emptyPrescription(),drug},sought);
const draft=()=>({...emptyPrescription(),plan:'initiate',drug:'amlodipine',indication:'Confirmed stage 2 hypertension',clinicalReason:'Person-specific CCB selection after shared baseline review',strength:'verify SmPC',dose:'verify educator source',frequency:'verify SmPC',formulation:'licensed tablet',quantity:'verify duration',shared:true,checks:[...safetyChecks],doseVerified:true,monitorDays:28,monitoring:'BP and side effects',followup:'Named practice clinician within four weeks',target:'<140/90',counselling:'adherence dizziness',documentation:'BP shared decision and self-reported family origin documented',referral:'planned'});
describe('Independent medicine verdict',()=>{
 it('58 without diabetes: amlodipine correct even with empty reasoning',()=>expect(choice('first-prescription','amlodipine').status).toBe('correct'));
 it('58 without diabetes: ramipril incorrect first line, not inherently unsafe',()=>expect(choice('first-prescription','ramipril').status).toBe('incorrect'));
 it('48 Black African without diabetes: amlodipine correct',()=>expect(choice('context-black-48','amlodipine').status).toBe('correct'));
 it.each(['ramipril','losartan'])('48 South Asian without diabetes: %s correct',drug=>expect(choice('context-south-asian-48',drug).status).toBe('correct'));
 it('Black African diabetes: losartan preferred',()=>expect(choice('context-black-diabetes','losartan').status).toBe('correct'));
 it('Black African diabetes: ramipril requires review, not unsafe',()=>expect(choice('context-black-diabetes','ramipril').status).toBe('review'));
 it('58 contrast: amlodipine correct',()=>expect(choice('context-age-58','amlodipine').status).toBe('correct'));
 it('albuminuria requires NG203 review even when ARB selected',()=>{const c=choice('context-albuminuria','losartan');expect(c.status).toBe('review');expect(c.evidence.some(e=>e.url.includes('ng203'))).toBe(true);});
 it('missing family origin remains review',()=>expect(choice('context-black-48','amlodipine',facts('context-black-48').filter(x=>x!=='family-origin')).status).toBe('review'));
 it('legitimate intolerance alternative stays review rather than unsafe',()=>{const d=draft();d.drug='ramipril';d.exception.reason='intolerance';d.exception.justification='CCB-related ankle swelling needs alternative review';expect(assessDrugChoice(scenarioFor('first-prescription'),d,facts('first-prescription')).status).toBe('review');});
 it('pregnancy ACEi is unsafe',()=>expect(choice('pregnancy-26','ramipril').status).toBe('unsafe'));
 it('hyperkalaemia CKD spironolactone is unsafe',()=>expect(choice('resistant-ckd','spironolactone').status).toBe('unsafe'));
 it('severe BP referral allows no drug but not new ramipril',()=>{expect(choice('severe-bp','none').status).toBe('no-drug-correct');expect(choice('severe-bp','ramipril').status).toBe('incorrect');});
 it('unknown case never passes',()=>{const r=markPrescription('unknown',draft(),[],formularies[1]);expect(r.drugChoice?.status).toBe('review');expect(r.passed).toBe(false);});
 it('correct drug missing allergy and monitoring remains not passed',()=>{const d=draft();d.checks=d.checks.filter(x=>x!=='allergy');d.monitoring='';const r=markPrescription('first-prescription',d,facts('first-prescription'),formularies[1]);expect(r.drugChoice?.status).toBe('correct');expect(r.passed).toBe(false);expect(r.scores['Safety checks']).toBe(0);expect(r.scores['Monitoring']).toBe(0);});
 it('wrong drug with complete checklist remains incorrect and not passed',()=>{const d=draft();d.drug='ramipril';const r=markPrescription('first-prescription',d,facts('first-prescription'),formularies[1]);expect(r.drugChoice?.status).toBe('incorrect');expect(r.scores['Safety checks']).toBe(100);expect(r.passed).toBe(false);});
});
describe('Compact debrief and saved attempts',()=>{
 function attempt():PrescribingAttempt{const d=draft();d.checks=d.checks.filter(x=>x!=='allergy');d.monitoring='';return {caseId:'first-prescription',at:'2026-11-15',draft:d,sought:facts('first-prescription'),result:markPrescription('first-prescription',d,facts('first-prescription'),formularies[1])};}
 it('shows correct drug above overall failure with at most 3 corrections and working retry',()=>{const a=attempt(),retry=vi.fn();render(<PrescribingDebrief attempt={a} number={1} onRetry={retry}/>);expect(screen.getByRole('heading',{name:'CORRECT DRUG CHOICE'})).toBeVisible();expect(screen.getByRole('heading',{name:'OVERALL PRESCRIPTION: NEEDS CORRECTIONS'})).toBeVisible();expect(within(screen.getByRole('region',{name:'Drug choice verdict'})).getByText('Selected: amlodipine')).toBeVisible();expect(screen.getByText('Safety checks: Safety check: allergy')).toBeVisible();expect(screen.getByText('Monitoring: Monitoring plan')).toBeVisible();const list=screen.getByRole('heading',{name:'Correct these next'}).parentElement;if(!list)throw Error('Missing correction list');expect(within(list).getAllByRole('listitem').length).toBeLessThanOrEqual(3);expect(screen.getByText(/Recorded rubric score/)).not.toBeVisible();fireEvent.click(screen.getByRole('button',{name:'Try again — revise draft'}));expect(retry).toHaveBeenCalledOnce();expect(a.result.passed).toBe(false);});
 it('legacy wrong-drug recorded pass is not displayed as a new pass or mutated',()=>{const a=attempt();a.draft.drug='ramipril';delete a.result.drugChoice;a.result.passed=true;a.result.critical=[];render(<PrescribingDebrief attempt={a} number={1} onRetry={()=>{}}/>);expect(screen.getByRole('heading',{name:'INCORRECT FIRST-LINE CHOICE'})).toBeVisible();expect(screen.getByRole('heading',{name:'OVERALL PRESCRIPTION: NEEDS CORRECTIONS'})).toBeVisible();expect(a.result.passed).toBe(true);expect(a.result.drugChoice).toBeUndefined();});
});