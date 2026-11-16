import { describe, expect, it } from 'vitest';
import { acceptLabRequest, emptyLabRequest, requestErrors, sendLabRequest, type LabRequest } from '@/lib/lab-request';
const valid = (): LabRequest => ({ ...emptyLabRequest(), stage: 'details', tests: ['renal', 'acr'], clinician: 'Fictional GP', clinicalDetails: 'Fictional hypertension review' });
describe('two-step laboratory request', () => {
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