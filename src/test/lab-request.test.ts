import { describe, expect, it } from 'vitest';
import { acceptLabRequest, caseHasLabTests, emptyLabRequest, requestErrors, sendLabRequest, type LabRequest } from '@/lib/lab-request';
import { hypertensionCases } from '@/lib/data';
const valid = (): LabRequest => ({ ...emptyLabRequest(), stage: 'details', tests: ['renal', 'acr'], clinician: 'Fictional GP', clinicalDetails: 'Fictional hypertension review' });
describe('two-step laboratory request', () => {
  it('automatically offers laboratory practice in all current cases with blood-test investigations', () => {
    expect(hypertensionCases).toHaveLength(22);
    expect(hypertensionCases.filter(caseHasLabTests).map(c => c.id)).toEqual(hypertensionCases.map(c => c.id));
  });
  it('does not offer laboratory requesting for observation-only cases', () => {
    expect(caseHasLabTests({ actions: [{ id: 'bp', category: 'Check Observations', label: 'Check BP', finding: '140/90' }] })).toBe(false);
    expect(caseHasLabTests({ actions: [{ id: 'risk', category: 'Check Results', label: 'Check cardiovascular risk', finding: 'QRISK3 12%' }] })).toBe(false);
  });
  it('requires test selection before completing a request', () => {
    const r = { ...valid(), tests: [] };
    expect(acceptLabRequest(r, '2026-11-16')).toBe(r);
  });
  it('requires clinical details and responsible clinician', () => {
    expect(requestErrors({ ...valid(), clinician: '', clinicalDetails: '' })).toHaveLength(2);
  });
  it('requires a contact route for urgent requests', () => {
    const r = { ...valid(), priority: 'urgent' as const };
    expect(acceptLabRequest(r, '2026-11-16')).toBe(r);
    expect(acceptLabRequest({ ...r, contact: 'Demo duty clinician' }, '2026-11-16').stage).toBe('accepted');
  });
  it('accepts first and records sent only after proceeding', () => {
    const r = valid();
    expect(sendLabRequest(r, 'later')).toBe(r);
    const accepted = acceptLabRequest(r, 'first');
    expect(accepted.stage).toBe('accepted');
    expect(sendLabRequest(accepted, 'later')).toMatchObject({ stage: 'sent', acceptedAt: 'first', sentAt: 'later' });
  });
  it('keeps postponed collection pending instead of sent', () => {
    const accepted = acceptLabRequest({ ...valid(), collection: 'postpone' }, 'first');
    expect(sendLabRequest(accepted, 'later')).toBe(accepted);
    expect(accepted.sentAt).toBeUndefined();
  });
});