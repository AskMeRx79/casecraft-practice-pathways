import { assessmentQuestions } from './data';

// Curated, fixed bank; reuse reviewed-in-prototype teaching rather than AI-generated answers.
export const lunchtimeQuestions = ['q1', 'q3', 'q5'].map((id) => {
  const question = assessmentQuestions.find((q) => q.id === id);
  if (!question) throw new Error(`Missing lunchtime question: ${id}`);
  return question;
});
export interface LunchtimeProgress { answers: number[]; position: number }
export const emptyLunchtimeProgress = (): LunchtimeProgress => ({ answers: [], position: 0 });
export const lunchtimeScore = (answers: number[]) => lunchtimeQuestions.reduce((score, q, i) => score + (answers[i] === q.correct ? 1 : 0), 0);