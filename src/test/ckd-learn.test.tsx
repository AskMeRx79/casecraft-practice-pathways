import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params }: { children: React.ReactNode; to: string; params?: Record<string, string> }) => (
    <a href={`${to}/${params?.['caseId'] ?? ''}`}>{children}</a>
  ),
}));

import { CkdLearnPanel } from '@/components/CkdLearnPanel';

describe('CKD Learn tab', () => {
  it('states the explicit ACEi/ARB offer thresholds in the at-a-glance strip', () => {
    render(<CkdLearnPanel />);
    const glance = screen.getByText('CKD + hypertension + ACR >30 mg/mmol, or CKD + diabetes + ACR ≥3 mg/mmol');
    expect(glance).toBeVisible();
    expect(within(glance.closest('div')!).getByText('Offer ACEi/ARB')).toBeVisible();
    expect(screen.queryByText('ACR >30, or diabetes + ACR ≥3')).toBeNull();
  });

  it('repeats the test in 1–2 weeks without changing the dose when creatinine rise <30% or eGFR fall <25%', () => {
    render(<CkdLearnPanel />);
    const response = screen.getByText('4. Respond and step up').closest('details')!;
    fireEvent.click(screen.getByText('4. Respond and step up'));
    expect(within(response).getByText('eGFR falls <25% (or creatinine rises <30%) → repeat the test in 1–2 weeks without changing the dose.')).toBeVisible();
    expect(within(response).queryByText(/do not modify the dose/)).toBeNull();
  });

  it('paints the case scenario cobalt and the guidance gold, and links to the existing CKD case', () => {
    const { container } = render(<CkdLearnPanel />);
    const cards = Array.from(container.querySelectorAll<HTMLElement>('section.card-surface'));
    expect(cards).toHaveLength(2);
    expect(cards[0]!.dataset['glossTone']).toBe('blue');
    expect(cards[1]!.dataset['glossTone']).toBe('gold');
    const link = screen.getByRole('link', { name: 'Open CKD case' });
    expect(link).toHaveAttribute('href', '/practicelab/hypertension/$caseId/albuminuric-ckd');
  });
});
