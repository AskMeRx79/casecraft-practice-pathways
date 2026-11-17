import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/lib/store';
import { LunchtimeQuiz } from '@/components/LunchtimeQuiz';
import { dailyQuestionIds, dayKey, lunchtimeBank, lunchtimeScore, progressForToday, questionsFor } from '@/lib/lunchtime';
const lunchtimeQuestions = questionsFor(dailyQuestionIds(dayKey()));
vi.mock('@/lib/idb', () => ({ idbGet: async () => undefined, idbSet: async () => undefined }));
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
function Results() { const { state } = useApp(); return <output data-testid="formal-attempts">{state.attempts.length}</output>; }
describe('daily lunchtime practice', () => {
  it('draws 5 distinct explained questions per day from a larger bank, stable within a day', () => {
    expect(lunchtimeBank.length).toBeGreaterThanOrEqual(15);
    expect(new Set(lunchtimeBank.map(q => q.id)).size).toBe(lunchtimeBank.length);
    lunchtimeBank.forEach(q => { expect(q.explanation.length).toBeGreaterThan(20); expect(q.options[q.correct]).toBeDefined(); });
    const a = dailyQuestionIds('2026-11-17');
    expect(a).toHaveLength(5); expect(new Set(a).size).toBe(5);
    expect(dailyQuestionIds('2026-11-17')).toEqual(a);
    const days = ['2026-11-18','2026-11-19','2026-11-20'].map(d => dailyQuestionIds(d).join());
    expect(days.some(d => d !== a.join())).toBe(true);
    const qs = questionsFor(a);
    expect(lunchtimeScore(qs.map(q => q.correct), qs)).toBe(5);
    expect(lunchtimeScore([], qs)).toBe(0);
  });
  it('resets saved progress when the day changes', () => {
    const old = { answers: [1], position: 1, day: '2026-11-16', questionIds: dailyQuestionIds('2026-11-16') };
    expect(progressForToday(old, '2026-11-17')).toMatchObject({ answers: [], position: 0, day: '2026-11-17' });
    expect(progressForToday(old, '2026-11-16')).toBe(old);
  });
  it('commits each answer, completes and retries independently of formal assessment', async () => {
    render(<AppProvider><LunchtimeQuiz/><Results/></AppProvider>);
    await waitFor(() => expect(screen.getAllByRole('radio')[0]).not.toBeDisabled());
    for (const q of lunchtimeQuestions) {
      expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
      fireEvent.click(screen.getByRole('radio', { name: q.options[q.correct] }));
      fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
      expect(screen.getAllByRole('radio')[0]).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: q === lunchtimeQuestions[lunchtimeQuestions.length - 1] ? 'See summary' : 'Next question' }));
    }
    expect(screen.getByText('5 of 5 correct')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId('formal-attempts')).toHaveTextContent('0');
    fireEvent.click(screen.getByRole('button', { name: 'Retry today’s set' }));
    expect(screen.getByRole('button', { name: 'Check answer' })).toBeDisabled();
    expect(screen.getByTestId('formal-attempts')).toHaveTextContent('0');
  });
});