import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/lib/store';
import { LunchtimeQuiz } from '@/components/LunchtimeQuiz';
import { lunchtimeQuestions, lunchtimeScore } from '@/lib/lunchtime';
vi.mock('@/lib/idb', () => ({ idbGet: async () => undefined, idbSet: async () => undefined }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
function Results() { const { state } = useApp(); return <output data-testid="formal-attempts">{state.attempts.length}</output>; }
describe('fixed lunchtime practice', () => {
  it('keeps the fixed set and marks selected answers, not unanswered questions', () => {
    expect(lunchtimeQuestions.map(q => q.id)).toEqual(['q1', 'q3', 'q5']);
    expect(lunchtimeScore([1, 2, 2])).toBe(3);
    expect(lunchtimeScore([0, 0, 0])).toBe(0);
    expect(lunchtimeScore([])).toBe(0);
  });
  it('commits each answer, completes and retries independently of formal assessment', async () => {
    render(<AppProvider><LunchtimeQuiz/><Results/></AppProvider>);
    await waitFor(() => expect(screen.getAllByRole('radio')[0]).not.toBeDisabled());
    for (const q of lunchtimeQuestions) {
      expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
      fireEvent.click(screen.getByRole('radio', { name: q.options[q.correct] }));
      fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
      expect(screen.getAllByRole('radio')[0]).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: q.id === 'q5' ? 'See summary' : 'Next question' }));
    }
    expect(screen.getByText('3 of 3 correct')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId('formal-attempts')).toHaveTextContent('0');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
    expect(screen.getByTestId('formal-attempts')).toHaveTextContent('0');
  });
});