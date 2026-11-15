import type { DrugChoice } from '@/lib/drug-choice';
import { GlossCard } from './GlossCard';

export function DrugChoiceVerdict({ choice }: { choice: DrugChoice }) {
  const correct = choice.status === 'correct' || choice.status === 'no-drug-correct';
  const heading = choice.status === 'no-drug-correct' ? 'CORRECT: NO NEW DRUG / REFER'
    : choice.status === 'correct' ? 'CORRECT DRUG CHOICE'
    : choice.status === 'unsafe' ? 'UNSAFE — DO NOT PRESCRIBE'
    : choice.status === 'review' ? 'REVIEW REQUIRED'
    : choice.recommended.startsWith('No new drug') ? 'INCORRECT: DRUG NOT APPROPRIATE NOW' : 'INCORRECT FIRST-LINE CHOICE';
  return <GlossCard color={correct ? 'emerald' : choice.status === 'review' ? 'gold' : 'red'} className="space-y-2 text-sm leading-relaxed" aria-label="Drug choice verdict">
    <h4 className={`text-lg font-extrabold ${correct ? 'text-success-strong' : choice.status === 'review' ? 'text-navy' : 'text-destructive'}`}>{heading}</h4>
    <p className="font-bold">Selected: {choice.selected === 'none' ? 'No new medicine' : choice.selected}</p>
    {!correct && <p><strong>Recommended:</strong> {choice.recommended}</p>}
    <p>{choice.why}</p>
  </GlossCard>;
}