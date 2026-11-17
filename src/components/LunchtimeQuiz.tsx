import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Coffee, RotateCcw } from 'lucide-react';
import { useApp } from '@/lib/store';
import { emptyLunchtimeProgress, lunchtimeScore, progressForToday, questionsFor } from '@/lib/lunchtime';
import { Bar, Chip, Panel, Pictogram, SafetyNote } from './kit';
import { Button } from './ui/button';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

export function LunchtimeQuiz() {
  const { state, update, ready } = useApp();
  const today = progressForToday(state.lunchtime);
  const { answers, position } = today;
  const questions = questionsFor(today.questionIds ?? []);
  useEffect(() => { if (ready && today !== state.lunchtime) update((s) => ({ ...s, lunchtime: today })); }, [ready, today, state.lunchtime, update]);
  const [pick, setPick] = useState<string>('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setPick(''); heading.current?.focus(); }, [position]);
  const q = questions[position];
  const submitted = answers[position] !== undefined;
  const saveAnswer = () => {
    const chosen = Number(pick);
    if (!q || pick === '' || submitted || !ready) return;
    update((s) => ({ ...s, lunchtime: { ...today, answers: [...today.answers, chosen] } }), { type: 'lunchtime_answer', detail: `${q.id}: ${chosen}` });
  };
  return <div className="mx-auto max-w-3xl">
    <div className="mb-5 flex items-center gap-3"><Pictogram icon={Coffee}/><div><h2 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">Lunchtime learning</h2><p className="text-muted-foreground">Hypertension · {questions.length} questions · about 5 minutes · new set each day</p></div></div>
    <div className="mb-4 flex flex-wrap gap-2"><Chip>Today’s set · changes daily</Chip><Chip tone="warn">Clinical review pending</Chip><Chip>Practice only · no assessment pass</Chip></div>
    {q ? <>
      <div className="mb-4 flex items-center gap-3"><p className="shrink-0 text-sm font-semibold">Question {position + 1} of {questions.length}</p><Bar value={position / questions.length * 100} label="Lunchtime quiz progress"/></div>
      <Panel color="blue">
        <Chip tone="primary">{q.domain}</Chip>
        <h3 id="lunchtime-question" className="mt-3 text-xl font-bold leading-relaxed">{q.stem}</h3>
        <RadioGroup aria-labelledby="lunchtime-question" value={submitted ? String(answers[position]) : pick} onValueChange={setPick} disabled={submitted || !ready} className="mt-4">
          {q.options.map((option, i) => <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-base ${String(i) === (submitted ? String(answers[position]) : pick) ? 'border-primary bg-primary-soft' : 'bg-card'}`}><RadioGroupItem id={`lunch-${q.id}-${i}`} value={String(i)} className="mt-1 shrink-0"/><span>{option}</span></label>)}
        </RadioGroup>
        {submitted && <div role="status" className="mt-4 border-l-4 border-primary bg-primary-soft p-4 text-base"><p className="font-bold text-navy">{answers[position] === q.correct ? 'Correct' : 'Not quite'} · {q.options[q.correct]}</p><p className="mt-2 leading-relaxed">{q.explanation}</p><a href="https://www.nice.org.uk/guidance/ng136/chapter/Recommendations" target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-primary underline">NICE NG136 recommendations</a></div>}
        <div className="mt-5">{submitted ? <Button onClick={() => update((s) => ({ ...s, lunchtime: { ...today, position: today.position + 1 } }))}>{position + 1 === questions.length ? 'See summary' : 'Next question'}<ArrowRight/></Button> : <Button disabled={pick === '' || !ready} onClick={saveAnswer}>Check answer</Button>}</div>
      </Panel>
    </> : <Panel color="blue"><CheckCircle2 className="mb-3 size-8 text-success-strong"/><h3 className="text-2xl font-bold">Lunchtime learning complete</h3><p role="status" className="mt-2 text-lg">{lunchtimeScore(answers, questions)} of {questions.length} correct</p><p className="mt-2 text-muted-foreground">Saved on this device. This practice does not change your case or assessment results.</p><div className="mt-5 flex flex-wrap gap-3"><Button variant="outline" onClick={() => update((s) => ({ ...s, lunchtime: emptyLunchtimeProgress() }), { type: 'lunchtime_retry', detail: 'Restart today’s question set' })}><RotateCcw/>Retry today’s set</Button><Button asChild><Link to="/gems/$gemId" params={{ gemId: 'hypertension-assessment' }}>Open hypertension Quick Gem<ArrowRight/></Link></Button></div></Panel>}
    <SafetyNote className="mt-5"/>
  </div>;
}