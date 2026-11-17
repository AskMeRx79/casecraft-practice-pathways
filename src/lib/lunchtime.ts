import { assessmentQuestions, type AssessmentQuestion } from './data';

// Curated, fixed bank (NICE NG136-based, clinical review pending); never AI-generated answers.
const q = (id: string, domain: string, stem: string, options: string[], correct: number, explanation: string): AssessmentQuestion => ({ id, domain, stem, options, correct, explanation });
const extra: AssessmentQuestion[] = [
  q('l1', 'Diagnosis', 'Clinic BP is 152/94 mmHg in an adult with no red flags. What should usually happen next to confirm hypertension?', ['Start treatment today', 'Offer ABPM (or HBPM if ABPM unsuitable)', 'Repeat clinic BP in 12 months', 'Refer to cardiology'], 1, 'NICE NG136 recommends ABPM to confirm a diagnosis when clinic BP is 140/90 mmHg or higher; HBPM is the alternative if ABPM is unsuitable or not tolerated.'),
  q('l2', 'Diagnosis', 'Which average ABPM daytime reading confirms stage 1 hypertension?', ['≥125/80 mmHg', '≥135/85 mmHg', '≥145/95 mmHg', '≥150/95 mmHg'], 1, 'Stage 1 is clinic BP 140/90–159/99 with ABPM/HBPM average 135/85–149/94 mmHg.'),
  q('l3', 'Measurement', 'The difference between arms is over 15 mmHg on two readings. What should you do?', ['Use the lower arm', 'Average both arms', 'Use the arm with the higher reading for future measurements', 'Ignore it'], 2, 'NICE advises repeating; if the difference stays above 15 mmHg, use the arm with the higher reading for subsequent measurements.'),
  q('l4', 'Measurement', 'When should you measure standing as well as seated BP?', ['Only in under-40s', 'In people with type 2 diabetes, postural symptoms or age 80+', 'Never in primary care', 'Only during ABPM'], 1, 'Measure seated and standing BP in people with type 2 diabetes, symptoms of postural hypotension, or aged 80 and over.'),
  q('l5', 'Safety', 'Clinic BP is 184/122 mmHg with new retinal haemorrhage. What is the appropriate action?', ['Arrange ABPM', 'Recheck in 4 weeks', 'Refer for same-day specialist assessment', 'Add a second drug and review next month'], 2, 'NG136: BP ≥180/120 with retinal haemorrhage or papilloedema, or life-threatening symptoms, needs same-day specialist assessment.'),
  q('l6', 'Pharmacology', 'A 47-year-old without diabetes, not of Black African or African-Caribbean family origin, needs step 1 treatment. What is usually offered first?', ['CCB', 'ACE inhibitor or ARB', 'Thiazide-like diuretic', 'Beta-blocker'], 1, 'Under 55 without T2DM and not of Black African/African-Caribbean family origin: offer an ACEi or ARB.'),
  q('l7', 'Pharmacology', 'A 50-year-old of self-reported Black African family origin without diabetes needs step 1 treatment. What is usually offered first?', ['ACE inhibitor', 'CCB', 'Beta-blocker', 'Alpha-blocker'], 1, 'Without T2DM, people of Black African or African-Caribbean family origin of any age are offered a CCB first. Family origin is self-reported, never assumed.'),
  q('l8', 'Pharmacology', 'Someone with type 2 diabetes of any age needs step 1 treatment. What is usually offered?', ['CCB', 'ACE inhibitor or ARB', 'Thiazide-like diuretic', 'No treatment'], 1, 'With T2DM, offer an ACEi or ARB at any age; consider an ARB in preference for Black African/African-Caribbean family origin.'),
  q('l9', 'Monitoring', 'After starting an ACE inhibitor, what should be checked?', ['Liver function only', 'Urea, electrolytes and eGFR', 'Full blood count only', 'Nothing routinely'], 1, 'Check renal function and potassium before and after starting (and after dose changes) for ACEi/ARB.'),
  q('l10', 'Targets', 'What is the usual clinic BP target for an adult under 80?', ['<150/90 mmHg', '<140/90 mmHg', '<130/70 mmHg', '<160/100 mmHg'], 1, 'Under 80: clinic target below 140/90 mmHg (ABPM/HBPM below 135/85).'),
  q('l11', 'Targets', 'What is the usual clinic BP target for someone aged 80 or over?', ['<130/80 mmHg', '<140/90 mmHg', '<150/90 mmHg', '<160/95 mmHg'], 2, 'Aged 80 and over: clinic target below 150/90 mmHg (ABPM/HBPM below 145/85), using clinical judgement for frailty.'),
  q('l12', 'Safety', 'A patient on ramipril reports a dry, persistent cough. What is a reasonable option?', ['Double the dose', 'Consider switching to an ARB', 'Add a beta-blocker', 'Stop all antihypertensives'], 1, 'ACE inhibitor cough is common; an ARB is a usual alternative. Always confirm with prescriber judgement and current BNF.'),
  q('l13', 'Safety', 'Amlodipine is started and the patient develops ankle swelling. What is this most likely to be?', ['Heart failure in every case', 'A common CCB adverse effect', 'An allergy', 'Dehydration'], 1, 'Peripheral oedema is a common dose-related CCB effect, but assess for other causes if in doubt.'),
  q('l14', 'Adherence', 'BP remains above target on two drugs. What should you check first?', ['Add a third drug immediately', 'Adherence and measurement technique', 'Refer for renal denervation', 'Switch both drugs'], 1, 'Before stepping up, check adherence, technique and lifestyle factors; confirm with home or ambulatory readings.'),
  q('l15', 'Lifestyle', 'Which lifestyle advice is supported for lowering BP?', ['Increase salt for energy', 'Reduce salt, alcohol and caffeine; stay active', 'Avoid all exercise', 'Use calcium supplements routinely'], 1, 'NICE supports reducing salt, excessive alcohol and caffeine, regular exercise and healthy diet; supplements are not recommended for BP lowering.'),
];
export const lunchtimeBank: AssessmentQuestion[] = [...['q1', 'q3', 'q5'].map((id) => {
  const found = assessmentQuestions.find((x) => x.id === id);
  if (!found) throw new Error(`Missing lunchtime question: ${id}`);
  return found;
}), ...extra];
export const DAILY_COUNT = 5;
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
// Deterministic per-day shuffle so everyone on a device sees the same set all day.
export function dailyQuestionIds(day: string, bank = lunchtimeBank, count = DAILY_COUNT): string[] {
  let seed = [...day].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  const ids = bank.map((x) => x.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, count);
}
export const questionsFor = (ids: string[]) => ids.map((id) => lunchtimeBank.find((x) => x.id === id)).filter((x): x is AssessmentQuestion => !!x);
export interface LunchtimeProgress { answers: number[]; position: number; day?: string; questionIds?: string[] }
export const emptyLunchtimeProgress = (day = dayKey()): LunchtimeProgress => ({ answers: [], position: 0, day, questionIds: dailyQuestionIds(day) });
export const progressForToday = (p: LunchtimeProgress, day = dayKey()) => (p.day === day && p.questionIds?.length ? p : emptyLunchtimeProgress(day));
export const lunchtimeScore = (answers: number[], questions: AssessmentQuestion[]) => questions.reduce((score, x, i) => score + (answers[i] === x.correct ? 1 : 0), 0);
