import { useEffect, useRef } from 'react';
import { firstPrescriptionPlan } from '@/lib/decision-teaching';
import { prescribingCorrections } from '@/lib/prescribing-teaching';
import { scenarioFor, type PrescribingAttempt } from '@/lib/prescribing';
import { assessDrugChoice, isDrugChoiceConfirmed } from '@/lib/drug-choice';
import { GlossCard } from './GlossCard';
import { Button } from './ui/button';
import { DrugChoiceVerdict } from './DrugChoiceVerdict';
import { lipidRxFor } from '@/lib/lipid-prescribing';

/** What an attempt amounts to: the medicine verdict, whether it passed, and the corrections in priority order. */
export function prescribingSummary(attempt: PrescribingAttempt) {
  // Old attempts are preserved; a derived verdict never rewrites their recorded result.
  const choice = attempt.result.drugChoice ?? assessDrugChoice(scenarioFor(attempt.caseId), attempt.draft, attempt.sought);
  const confirmed = isDrugChoiceConfirmed(choice);
  const passed = attempt.result.passed && confirmed && attempt.result.critical.length === 0;
  const corrections = prescribingCorrections(attempt);
  const priority:Record<string,number>={'Safety checks':0,Monitoring:1,Escalation:2,'Assessment':3,'Prescribing choice':4,'Clinical context':4,'Dose / formulation':5};
  const actionable = corrections.filter(c => c.domain !== 'Drug choice').sort((a,b)=>(priority[a.domain]??6)-(priority[b.domain]??6)).flatMap(c => c.fields.length ? c.fields.map(field => ({ key: `${c.domain}:${field}`, text: `${c.domain}: ${field}`, detail: c.change, critical: c.critical })) : [{ key: c.domain, text: c.change, detail: c.why, critical: c.critical }]);
  const standalone = attempt.result.critical.filter(t => !corrections.some(c => c.ruleMessage === t)).map(text => ({ key: text, text, detail: text, critical: true }));
  const seen=new Set<string>();
  const items = [...standalone, ...actionable].sort((a,b) => Number(b.critical) - Number(a.critical)).filter(item=>{const field=item.text.split(': ').slice(1).join(': ')||item.text;if(seen.has(field))return false;seen.add(field);return true;});
  if (!confirmed && !items.length) items.push({ key: 'choice', text: 'Resolve the drug-choice review before approval.', detail: choice.why, critical: false });
  return { choice, confirmed, passed, corrections, items };
}

export function PrescribingDebrief({ attempt, number, onRetry }: { attempt: PrescribingAttempt; number: number; onRetry: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const { choice, confirmed, passed, corrections, items } = prescribingSummary(attempt);
  const top = items.slice(0,3), other = items.slice(3);
  useEffect(() => { ref.current?.focus(); ref.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' }); }, [attempt]);
  return <section ref={ref} tabIndex={-1} aria-label="Prescribing Debrief" aria-live="polite" aria-atomic="true" className="space-y-4 text-sm leading-relaxed">
    <h3 className="sr-only">Prescribing Debrief</h3>
    <DrugChoiceVerdict choice={choice}/>
    <div className="border-y py-4">
      <h4 className="text-lg font-extrabold text-primary">OVERALL PRESCRIPTION: {passed ? 'PASSED' : 'NEEDS CORRECTIONS'}</h4>
      <p className="mt-2">{passed ? 'All configured training checks passed. This is not a prescription to sign or clinical approval.' : confirmed ? 'Correct medicine decision. Prescription NOT yet safe to sign: complete the checks below.' : 'The drug decision and the remaining prescription checks need correction or review; not passed.'}</p>
      {!attempt.result.drugChoice && <p className="mt-2 text-xs text-muted-foreground">Earlier saved attempt: drug verdict derived from its recorded draft and requested facts. The original result is retained; review or incorrect choices are not shown as passed.</p>}
    </div>
    {!passed && <div><h4 className="font-bold">Correct these next</h4><ul className="ml-5 mt-2 list-disc space-y-2">{top.map(item => <li key={item.key}>{item.text}</li>)}</ul></div>}
    <Button variant="outline" onClick={onRetry}>Try again — revise draft</Button>
    <details><summary className="cursor-pointer font-semibold text-primary">Other prescription checks{other.length ? ` (${other.length})` : ''}</summary>
      <ul className="ml-5 mt-3 list-disc space-y-2">{other.map(item => <li key={item.key}>{item.text}</li>)}</ul>
      <div className="mt-4 space-y-3"><h4 className="font-bold">Critical safety issues</h4>{attempt.result.critical.length ? <ul className="ml-5 list-disc">{attempt.result.critical.map(t => <li key={t}>{t}</li>)}</ul> : <p>No critical failure recorded; educator approval is still required.</p>}
      <h4 className="font-bold">What to change in your draft</h4>{corrections.map(c => <details key={c.domain}><summary className="cursor-pointer font-semibold">{c.domain} · {c.fields.join('; ')}</summary><p className="mt-2">{c.change}</p><p className="mt-2 break-words"><strong>Submitted:</strong> {c.entered}</p><p className="mt-2"><strong>Why:</strong> {c.why}</p></details>)}
      {attempt.caseId === 'first-prescription' && <details><summary className="cursor-pointer font-semibold">Corrected exemplar PLAN — not a prescription</summary><ol className="ml-5 mt-2 list-decimal space-y-2">{firstPrescriptionPlan.map(t => <li key={t}>{t}</li>)}</ol></details>}
      <h4 className="font-bold">Next attempt checklist</h4><p>Keep valid findings and checks, correct the saved draft, verify sources and monitoring, then resubmit. {lipidRxFor(attempt.caseId)?'Guideline doses are checked by deterministic rules; verify in the BNF before real use.':'No numeric dose is auto-approved.'}</p></div>
    </details>
    <details><summary className="cursor-pointer font-semibold text-primary">References</summary><div className="mt-2 space-y-2">{choice.evidence.map(s => <a className="block text-primary underline" key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>)}</div><p className="mt-2 text-xs text-muted-foreground">Family origin is self-reported, never image-derived.</p></details>
    <details><summary className="cursor-pointer font-semibold">Educator details · attempt {number}</summary><GlossCard color="blue" className="mt-3"><p>Recorded rubric score: {attempt.result.pct}%</p><dl className="mt-2 space-y-1">{Object.entries(attempt.result.scores).map(([domain,score]) => <div key={domain} className="flex justify-between gap-4"><dt>{domain}</dt><dd>{score}%</dd></div>)}</dl><p className="mt-3">{attempt.result.educatorStatus}</p></GlossCard></details>
    <p className="text-xs text-muted-foreground">Latest submitted draft shown. Best safe training attempt remains in history; later failures are not passed. Clinical sign-off and dose verification remain pending.</p>
  </section>;
}
