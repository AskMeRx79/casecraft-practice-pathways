import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { stepOne, contrastContexts } from '@/lib/treatment-context';
import { clinicalTechniques, techniquesForAction } from '@/lib/clinical-techniques';
import { hypertensionCases, canCommitDecision } from '@/lib/data';
import { inclusivePatientImages } from '@/lib/patient-portraits';
import { emptyPrescription, markPrescription, scenarioFor, safetyChecks } from '@/lib/prescribing';
import { formularies } from '@/lib/formulary';
import { ClinicalTechniqueCard } from '@/components/ClinicalTechniqueCard';
afterEach(cleanup);
describe('NICE context distinctions',()=>{
 it('48 Black African without T2DM: CCB',()=>expect(stepOne(contrastContexts['context-black-48']).drugs).toEqual(['amlodipine']));
 it('48 South Asian without T2DM: ACEi/ARB, not a separate Asian rule',()=>expect(stepOne(contrastContexts['context-south-asian-48']).drugs).toEqual(['ramipril','losartan']));
 it('48 Black African with T2DM: ARB preferred, not ACEi contraindication',()=>expect(stepOne(contrastContexts['context-black-diabetes']).drugs).toEqual(['losartan']));
 it('58 without T2DM: CCB irrespective of family origin',()=>expect(stepOne(contrastContexts['context-age-58']).drugs).toEqual(['amlodipine']));
 it('albuminuric CKD uses renin–angiotensin context instead of simple age CCB',()=>expect(stepOne(contrastContexts['context-albuminuria']).drugs).toEqual(['losartan']));
 it('pregnancy or disease-specific uncertainty never automatically selects a class',()=>{expect(stepOne({...contrastContexts['context-age-58'],pregnancy:true}).drugs).toEqual([]);expect(stepOne({...contrastContexts['context-age-58'],diseaseOverride:true}).class).toBe('review');});
 it('requires explicitly requested family origin before the comparison decision',()=>{const c=hypertensionCases.find(c=>c.id==='context-black-48');if(!c)throw Error('Missing contrast');expect(canCommitDecision(c.decisions[0],c.decisions[0].requires.filter(id=>id!=='family-origin'))).toBe(false);expect(canCommitDecision(c.decisions[0],c.decisions[0].requires)).toBe(true);});
 it.each(Object.keys(contrastContexts))('only preferred eligible draft passes context gate in %s',id=>{
  const c=scenarioFor(id);if(!c)throw Error('Missing scenario');const drug=c.safeDrugs[0];
  const d={...emptyPrescription(),plan:'initiate',drug,clinicalReason:c.plan,indication:'Confirmed stage 2 hypertension',strength:'verify SmPC',dose:'verify educator source',frequency:'verify SmPC',formulation:'licensed tablet',quantity:'verify duration',shared:true,checks:[...safetyChecks],doseVerified:true,monitorDays:c.monitorDays,monitoring:'BP renal potassium symptoms',followup:'Named clinician planned follow-up',target:c.context?.albuminuria?'<130/80':'<140/90',counselling:'adherence dizziness',documentation:'BP shared family origin and source-dependent plan documented',referral:'planned'};
  expect(markPrescription(id,d,c.required,formularies[1]).passed).toBe(id!=='context-albuminuria');
  if(id==='context-albuminuria')expect(markPrescription(id,d,c.required,formularies[1]).drugChoice?.status).toBe('review');
  expect(markPrescription(id,{...d,drug:drug==='amlodipine'?'ramipril':'amlodipine'},c.required,formularies[1]).passed).toBe(false);
  expect(markPrescription(id,d,c.required.filter(x=>x!=='family-origin'),formularies[1]).passed).toBe(false);
 });
 it('does not automatically pass a nonpreferred ACEi for Black African diabetes',()=>{const c=scenarioFor('context-black-diabetes');if(!c)throw Error('missing');const r=markPrescription(c.id,{...emptyPrescription(),drug:'ramipril',plan:'initiate'},c.required,formularies[1]);expect(r.scores['Clinical context']).toBe(0);expect(r.passed).toBe(false);});
});
describe('Illustrated examination integration',()=>{
 it('maps all 22 cases to independent local portraits',()=>{expect(hypertensionCases.every(c=>Boolean(inclusivePatientImages[c.id]))).toBe(true);expect(new Set(Object.values(inclusivePatientImages)).size).toBe(22);});
 it('maps standing actions to postural and BP technique to seated/cuff/home',()=>{expect(techniquesForAction('advanced','standing','Check Observations')).toEqual(['postural']);expect(techniquesForAction('foundation','confirm','Check Observations')).toEqual(['seated','cuff','home']);});
 it('provides seven distinct local diagrams with accessible descriptions and sources',()=>{expect(new Set(clinicalTechniques.map(t=>t.image)).size).toBe(7);expect(clinicalTechniques.every(t=>t.alt.length>40&&t.caption.length>40&&t.source.url.startsWith('https://www.nice.org.uk/'))).toBe(true);});
 it('supports keyboard-accessible enlargement and closes with Escape',()=>{render(<ClinicalTechniqueCard technique={clinicalTechniques[0]}/>);fireEvent.click(screen.getByRole('button',{name:'Enlarge Seated BP: set up a reliable reading'}));expect(screen.getByRole('dialog')).toBeVisible();fireEvent.click(screen.getByRole('button',{name:'Zoom illustration'}));expect(screen.getByRole('button',{name:'Fit illustration'})).toBeVisible();fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});expect(screen.queryByRole('dialog')).toBeNull();});
});