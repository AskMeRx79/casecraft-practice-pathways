import { useState } from 'react';
import { ClipboardList, Send, CheckCircle2, ArrowLeft, RotateCcw } from 'lucide-react';
import { useApp } from '@/lib/store';
import type { PathwayCase } from '@/lib/data';
import { acceptLabRequest, emptyLabRequest, labTests, requestErrors, sendLabRequest, type LabRequest } from '@/lib/lab-request';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Chip, Panel, Pictogram } from './kit';

export function LabRequestStudio({ caseContext }: { caseContext?: PathwayCase }) {
  const { state, update, ready } = useApp();
  const r = (caseContext ? state.caseLabRequests?.[caseContext.id] : state.labRequest) ?? emptyLabRequest();
  const [search, setSearch] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const save = (next: LabRequest, event?: string) => update(s => caseContext ? ({ ...s, caseLabRequests: { ...s.caseLabRequests, [caseContext.id]: next } }) : ({ ...s, labRequest: next }), event ? { type: event, detail: `${caseContext?.id ?? 'learn'}: fictional laboratory-request practice only` } : undefined);
  const patch = (fields: Partial<LabRequest>) => { save({ ...r, ...fields }); setErrors([]); };
  const selected = labTests.filter(t => r.tests.includes(t.id));
  const locked = r.stage === 'accepted' || r.stage === 'sent';
  if (!ready) return <p role="status">Loading saved practice request…</p>;
  return <section aria-label="Laboratory requesting practice" className="space-y-5 text-base leading-relaxed">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold">Request tests, complete the order</h2><p className="mt-1 text-muted-foreground">ICE-style laboratory requesting</p></div><Chip tone="primary">Training simulation · no laboratory connection</Chip></div>
    <ol aria-label="Request progress" className="grid grid-cols-2 gap-2"><li aria-current={r.stage === 'select' ? 'step' : undefined} className="border-b-4 border-primary py-2 font-bold text-primary">1. Request tests</li><li aria-current={r.stage !== 'select' ? 'step' : undefined} className={`border-b-4 py-2 font-bold ${r.stage === 'select' ? 'border-border text-muted-foreground' : 'border-primary text-primary'}`}>2. Complete &amp; send</li></ol>
    <div className="border-l-4 border-primary bg-primary-soft p-4"><p className="font-bold text-navy">{caseContext?.patient.name ?? 'David'} · age {caseContext?.patient.age ?? 62} · fictional patient</p><p>{caseContext?.title ?? 'Hypertension review'}. Prepare a laboratory request for investigations you consider relevant.</p><p className="mt-1 text-sm text-muted-foreground">{caseContext ? `Practice record: ${caseContext.id}` : 'Demo record FLX-DEMO-062'} · no real identifiers or patient information.</p></div>
    <Panel color="blue">
      <div className="mb-4 flex items-center gap-3"><Pictogram icon={r.stage === 'select' ? ClipboardList : Send}/><h3 className="text-xl font-bold">{r.stage === 'select' ? 'Laboratory Medicine' : 'Request details'}</h3></div>
      {r.stage === 'select' ? <>
        <label className="block font-semibold" htmlFor="lab-search">Search tests</label><Input id="lab-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Test name or profile" className="mt-2 text-base"/>
        <fieldset className="mt-5"><legend className="font-semibold">Available tests</legend><div className="mt-2 divide-y">{labTests.filter(t => `${t.name} ${t.detail}`.toLowerCase().includes(search.toLowerCase())).map(t => <label key={t.id} className="flex cursor-pointer items-start gap-3 py-4"><input type="checkbox" className="mt-1 size-5 accent-primary" checked={r.tests.includes(t.id)} onChange={e => patch({ tests: e.target.checked ? [...r.tests, t.id] : r.tests.filter(id => id !== t.id) })}/><span><span className="block font-semibold text-navy">{t.name}</span><span className="block text-muted-foreground">{t.detail}</span><span className="text-sm text-primary">{t.specimen} specimen</span></span></label>)}</div></fieldset>
        {!labTests.some(t => `${t.name} ${t.detail}`.toLowerCase().includes(search.toLowerCase())) && <p role="status">No matching tests.</p>}
        <p className="mt-4 font-semibold">{selected.length} test{selected.length === 1 ? '' : 's'} selected</p>
        <Button className="mt-3" disabled={!selected.length} onClick={() => patch({ stage: 'details' })}>Continue with request <Send/></Button>
      </> : <>
        <h4 className="font-semibold">Selected tests</h4><ul className="mb-5 mt-2 list-disc pl-5">{selected.map(t => <li key={t.id}>{t.name} · {t.specimen}</li>)}</ul>
        <fieldset disabled={locked} className="grid gap-5 md:grid-cols-2">
          <label className="font-semibold">Requesting clinician<select aria-label="Requesting clinician" className="mt-2 block min-h-11 w-full rounded-md border bg-background p-2 font-normal" value={r.clinician} onChange={e => patch({ clinician: e.target.value })}><option value="">Choose responsible clinician</option><option value="Dr Alex Morgan (fictional GP)">Dr Alex Morgan (fictional GP)</option></select></label>
          <label className="font-semibold">Location<Input className="mt-2 text-base font-normal" value="Flexylen demo practice" readOnly/></label>
          <label className="font-semibold md:col-span-2">Global clinical details<Textarea className="mt-2 text-base font-normal" placeholder="Clinical indication and relevant context — fictional details only" value={r.clinicalDetails} onChange={e => patch({ clinicalDetails: e.target.value })}/></label>
          <label className="font-semibold">Priority<select aria-label="Priority" className="mt-2 block min-h-11 w-full rounded-md border bg-background p-2 font-normal" value={r.priority} onChange={e => patch({ priority: e.target.value === 'urgent' ? 'urgent' : 'routine' })}><option value="routine">Routine</option><option value="urgent">Urgent</option></select></label>
          <label className="font-semibold">Contact route {r.priority === 'urgent' ? '(required)' : '(optional)'}<Input className="mt-2 text-base font-normal" placeholder="e.g. demo duty-clinician contact" value={r.contact} onChange={e => patch({ contact: e.target.value })}/></label>
          <fieldset className="md:col-span-2"><legend className="font-semibold">Sample collection</legend>{([{ value: 'now', label: 'Collect now' }, { value: 'unspecified', label: 'Print form now; collect later (unspecified date/time)' }, { value: 'postpone', label: 'Postpone collection and printing — pending queue' }] as const).map(o => <label key={o.value} className="mt-2 flex items-start gap-3"><input className="mt-1 size-4 accent-primary" type="radio" name="collection" checked={r.collection === o.value} onChange={() => patch({ collection: o.value })}/>{o.label}</label>)}</fieldset>
        </fieldset>
        {errors.length > 0 && <div role="alert" className="mt-4 border-l-4 border-destructive bg-destructive-soft p-3"><ul className="list-disc pl-5">{errors.map(e => <li key={e}>{e}</li>)}</ul></div>}
        {r.stage === 'details' && <div className="mt-5 flex flex-wrap gap-3"><Button variant="outline" onClick={() => patch({ stage: 'select' })}><ArrowLeft/>More tests</Button><Button onClick={() => { const issues = requestErrors(r); setErrors(issues); if (!issues.length) save(acceptLabRequest(r, new Date().toISOString()), 'lab_request_accepted'); }}>Accept request</Button></div>}
        {locked && <div className="mt-5 border-t pt-5" role="status">
          {r.stage === 'sent' ? <><h4 className="flex items-center gap-2 text-lg font-bold text-success-strong"><CheckCircle2/>Request sent — simulation complete</h4><p className="mt-2">Saved to {caseContext ? `${caseContext.patient.name}’s` : 'David’s'} fictional practice record. No request or specimen has been sent to a real laboratory.</p><p className="text-sm text-muted-foreground">{r.sentAt ? new Date(r.sentAt).toLocaleString('en-GB') : ''}</p></> : r.collection === 'postpone' ? <><h4 className="text-lg font-bold">Request accepted — pending sample collection</h4><p className="mt-2">No form printed. The order is held in the simulated pending queue, not marked as sent.</p></> : <><h4 className="text-lg font-bold">Request form preview · simulation only</h4><p className="mt-2">{r.collection === 'now' ? 'Collection date/time must match actual specimen collection.' : 'Collection date/time is unspecified: record it on the form and specimen when collected.'} Match the patient, tests and specimen labels before dispatch.</p><p className="mt-2 text-sm text-muted-foreground">Proceed records the electronic request; it does not confirm specimen receipt or produce a real request form.</p><Button className="mt-4" onClick={() => save(sendLabRequest(r, new Date().toISOString()), 'lab_request_sent')}><Send/>Simulate print &amp; proceed</Button></>}
          <Button variant="outline" className="mt-4" onClick={() => { save(emptyLabRequest()); setSearch(''); setErrors([]); }}><RotateCcw/>Practise again</Button>
        </div>}
      </>}
    </Panel>
    <p className="text-sm text-muted-foreground">Adapted from Southampton Pathology TPP/ICE GP requesting guide, v3.0 (30 May 2013), pp. 3–10. Historical workflow reference, not current local policy or a clinically validated test list. Educator review pending. No results, physical specimen dispatch or live ICE integration.</p>
  </section>;
}