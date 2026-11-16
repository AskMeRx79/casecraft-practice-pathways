import type { ClinicalCase } from './data';

// Eligibility comes from the case's investigation actions, not medicine choice or a request's completion.
export function caseHasLabTests(c: Pick<ClinicalCase, 'actions'>): boolean {
  return c.actions.some(a => a.category === 'Check Results' && /blood|renal|electrolyte|creatinine|eGFR|potassium|sodium|HbA1c|lipid|ACR|U&Es/i.test(`${a.label} ${a.finding}`));
}

export const labTests = [
  { id: 'renal', name: 'Renal profile / electrolytes', specimen: 'Blood', detail: 'Creatinine, eGFR, sodium and potassium · illustrative local profile' },
  { id: 'acr', name: 'Urine albumin:creatinine ratio (ACR)', specimen: 'Urine', detail: 'Albuminuria assessment' },
  { id: 'hba1c', name: 'HbA1c', specimen: 'Blood', detail: 'Glycaemic assessment' },
  { id: 'lipids', name: 'Lipid profile', specimen: 'Blood', detail: 'Cardiovascular risk assessment' },
] as const;
export interface LabRequest {
  tests: string[]; clinicalDetails: string; clinician: string;
  priority: 'routine' | 'urgent'; contact: string;
  collection: 'now' | 'unspecified' | 'postpone';
  stage: 'select' | 'details' | 'accepted' | 'sent';
  acceptedAt?: string; sentAt?: string;
}
export const emptyLabRequest = (): LabRequest => ({ tests: [], clinicalDetails: '', clinician: '', priority: 'routine', contact: '', collection: 'now', stage: 'select' });
export function requestErrors(r: LabRequest): string[] {
  const errors: string[] = [];
  if (!r.tests.length || r.tests.some(id => !labTests.some(t => t.id === id))) errors.push('Select at least one available test.');
  if (!r.clinician.trim()) errors.push('Choose the responsible requesting clinician.');
  if (!r.clinicalDetails.trim()) errors.push('Enter the clinical reason for the request.');
  if (r.priority === 'urgent' && !r.contact.trim()) errors.push('Urgent requests need a contact route for the responsible clinician.');
  return errors;
}
export function acceptLabRequest(r: LabRequest, at: string): LabRequest {
  if (r.stage !== 'details' || requestErrors(r).length) return r;
  return { ...r, stage: 'accepted', acceptedAt: at };
}
export function sendLabRequest(r: LabRequest, at: string): LabRequest {
  if (r.stage !== 'accepted' || r.collection === 'postpone' || requestErrors(r).length) return r;
  return { ...r, stage: 'sent', sentAt: at };
}