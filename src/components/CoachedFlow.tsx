import { useRef, useState, type ReactNode } from "react";
import { Activity, ArrowLeft, ArrowRight, DoorOpen, FileText, FlaskConical, Pill, Volume2, VolumeX } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import { type LabReport, bmi, bpTechnique, stageState, visitObservations, type ClinicLetter, type CoachItem, type CoachStage, type ObservationsTaken, type PatientRecord } from "@/lib/assessment-pilot";
import { KorotkoffTrainer } from "./KorotkoffTrainer";
import { TechniqueCards } from "./ClinicalTechniqueCard";
import { cn } from "@/lib/utils";
import { AiImageLabel } from "./AiImageLabel";
import { CoachedConsultation } from "./CoachedConsultation";
import { ListenButton, type PatientVoice } from "./ListenButton";
import { Button } from "./ui/button";

type Step = "record" | "arrive" | "decide" | number;
const recordTabs = [{ id: "letters", label: "Letters", Icon: FileText }, { id: "results", label: "Results", Icon: FlaskConical }, { id: "medicines", label: "Medicines", Icon: Pill }, { id: "observations", label: "Observations", Icon: Activity }] as const;

/** A simulated clinic letter laid out as a document. */
function LetterDocument({ letter, patient, onBack }: { letter: ClinicLetter; patient: string; onBack: () => void }) {
  const Part = ({ title, items }: { title: string; items: string[] }) => <section className="mt-4"><h5 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{title}</h5><ul className="mt-1 list-disc space-y-1 pl-5">{items.map((x) => <li key={x}>{x}</li>)}</ul></section>;
  return (
    <article className="rounded-lg border bg-white p-4 text-sm text-slate-900 shadow-sm" data-letter={letter.id} aria-label={letter.title}>
      <Button type="button" size="sm" variant="ghost" className="-ml-2 mb-2" onClick={onBack}><ArrowLeft aria-hidden />All letters</Button>
      <header className="border-b pb-3"><p className="font-bold">{letter.department}</p>{letter.address.map((l) => <p key={l}>{l}</p>)}<p className="mt-2 text-xs text-slate-500">{letter.date} · Simulated letter for training</p></header>
      <p className="mt-3">To: {letter.to}</p>
      <p className="mt-1 font-semibold">Re: {patient}</p>
      <Part title="Diagnoses" items={letter.diagnoses} />
      <Part title="Examination" items={letter.examination} />
      <Part title="Results" items={letter.results} />
      <section className="mt-4 rounded-lg border-l-4 border-primary bg-primary-soft p-3" data-letter-recommendations><h5 className="text-xs font-bold uppercase tracking-wide text-navy">Recommendations for the GP practice</h5><ul className="mt-1 list-disc space-y-1 pl-5">{letter.recommendations.map((x) => <li key={x}>{x}</li>)}</ul></section>
      <p className="mt-4">{letter.from}</p>
    </article>
  );
}

/** The patient's record as the clinician sees it: letters, results, medicines and earlier observations. */
/** Laboratory and clinic reports as a results list: tap one to open the full panel with reference ranges. */
function LabReports({ reports, patient }: { reports: LabReport[]; patient: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const report = reports.find((r) => r.id === open);
  if (report) return (
    <article data-lab-report={report.id}>
      <Button type="button" size="sm" variant="ghost" className="-ml-2 mb-2" onClick={() => setOpen(null)}><ArrowLeft aria-hidden />All results</Button>
      <p className="text-lg font-bold text-navy">{report.title}</p>
      <p className="text-xs text-muted-foreground">{report.from} · {report.when} · {patient} · Simulated report for training</p>
      {report.tests && <table className="mt-3 w-full border-collapse text-sm"><thead><tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="py-2 pr-2 font-bold">Test</th><th className="py-2 pr-2 font-bold">Result</th><th className="py-2 pr-2 font-bold">Reference range</th><th className="py-2 font-bold"><span className="sr-only">Flag</span></th></tr></thead>
        <tbody>{report.tests.map((t) => <tr key={t.name} className={cn("border-b", t.flag && "bg-warning-soft")} data-flag={t.flag}><th scope="row" className="py-2 pr-2 text-left font-normal">{t.name}</th><td className={cn("py-2 pr-2", t.flag ? "font-bold text-navy" : "font-semibold text-navy")}>{t.value}{t.unit ? ` ${t.unit}` : ""}</td><td className="py-2 pr-2 text-muted-foreground">{t.range ?? ""}</td><td className="py-2 font-bold text-navy">{t.flag ? <abbr title={t.flag === "H" ? "Above the reference range" : "Below the reference range"}>{t.flag}</abbr> : ""}</td></tr>)}</tbody></table>}
      {report.text && <ul className="mt-3 list-disc space-y-1 pl-5">{report.text.map((x) => <li key={x}>{x}</li>)}</ul>}
    </article>);
  return <ul className="space-y-2" data-lab-reports>{reports.map((r) => { const flags = (r.tests ?? []).filter((t) => t.flag).length; return <li key={r.id}><button type="button" className="flex w-full items-center gap-3 rounded-lg border p-3 text-left" onClick={() => setOpen(r.id)}><FlaskConical className="size-4 shrink-0 text-primary" aria-hidden /><span className="flex-1"><span className="block font-semibold text-navy">{r.title}</span><span className="block text-xs text-muted-foreground">{r.when} · {r.from}</span></span>{flags > 0 && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold text-navy" data-report-flags={flags}>{flags} outside range</span>}<ArrowRight className="size-4 text-muted-foreground" aria-hidden /></button></li>; })}</ul>;
}

export function PatientRecordView({ c, record }: { c: PathwayCase; record: PatientRecord }) {
  const [tab, setTab] = useState<(typeof recordTabs)[number]["id"]>(record.letters.length ? "letters" : "results");
  const [letter, setLetter] = useState<string | null>(null);
  const open = record.letters.find((l) => l.id === letter);
  return (
    <div className="rounded-xl border bg-card" data-patient-record>
      <div className="rounded-t-xl bg-navy px-4 py-3 text-primary-foreground">
        <p className="text-lg font-bold">{c.patient.name} · {c.patient.age} · {c.patient.sex}</p>
        <p className="text-sm opacity-90">{record.problems.join(" · ")}</p>
      </div>
      <div className="flex flex-wrap gap-1 border-b p-2" role="tablist" aria-label="Record sections">
        {recordTabs.map(({ id, label, Icon }) => <Button key={id} role="tab" size="sm" aria-selected={tab === id} variant={tab === id ? "default" : "ghost"} onClick={() => { setTab(id); setLetter(null); }}><Icon aria-hidden />{label}</Button>)}
      </div>
      <div className="p-3 text-sm" role="tabpanel">
        {tab === "letters" && record.letters.length === 0 && <p className="text-muted-foreground">No letters on record.</p>}
        {tab === "letters" && (open ? <LetterDocument letter={open} patient={`${c.patient.name}, ${c.patient.age}`} onBack={() => setLetter(null)} /> : <ul className="space-y-2">{record.letters.map((l) => <li key={l.id}><button type="button" className="flex w-full items-center gap-3 rounded-lg border p-3 text-left" onClick={() => setLetter(l.id)}><FileText className="size-4 shrink-0 text-primary" aria-hidden /><span className="flex-1"><span className="block font-semibold text-navy">{l.title}</span><span className="block text-xs text-muted-foreground">{l.date}</span></span><ArrowRight className="size-4 text-muted-foreground" aria-hidden /></button></li>)}</ul>)}
        {tab === "results" && (record.reports?.length ? <LabReports reports={record.reports} patient={`${c.patient.name}, ${c.patient.age}`} /> : <ul className="space-y-2">{record.results.map((r) => <li key={r.when + r.text} className="flex flex-wrap justify-between gap-2"><span className="text-muted-foreground">{r.when}</span><span className="font-semibold text-navy">{r.text}</span></li>)}</ul>)}
        {tab === "medicines" && <><ul className="divide-y">{record.medicines.map((m) => <li key={m.name} className="flex flex-wrap justify-between gap-2 py-2"><span className="font-semibold text-navy">{m.name}</span><span className="text-muted-foreground">{m.directions}</span></li>)}</ul><p className="mt-2 text-xs text-muted-foreground">{record.medicinesNote}</p></>}
        {tab === "observations" && <ul className="space-y-2">{record.observations.map((r) => <li key={r.when} className="flex flex-wrap justify-between gap-2"><span className="text-muted-foreground">{r.when}</span><span className="font-semibold text-navy">{r.text}</span></li>)}</ul>}
      </div>
    </div>
  );
}

/**
 * Observations the learner may choose to take. Blood pressure can be measured (position, cuff, then the cuff
 * sounds) or the recorded reading reviewed. Coached mode gives feedback and optional help; assessment is silent.
 */
export function ObservationsPanel({ c, taken, onChange, silent }: { c: PathwayCase; taken: ObservationsTaken; onChange: (o: ObservationsTaken) => void; silent?: boolean }) {
  const v = visitObservations[c.id];
  const [measuring, setMeasuring] = useState(false);
  const male = c.patient.sex.toLowerCase().startsWith("m");
  const obj = male ? "him" : "her", poss = male ? "his" : "her";
  if (!v) return null;
  const tech = bpTechnique(c.id, taken);
  const Choice = ({ legend, options, value, onPick }: { legend: string; options: { id: string; text: string; right?: boolean }[]; value?: string; onPick: (id: string) => void }) => <fieldset className="mt-3"><legend className="text-sm font-semibold">{legend}</legend><div className="mt-1 space-y-1" role="radiogroup" aria-label={legend}>{options.map((o) => <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onPick(o.id)} className={cn("block w-full rounded-lg border p-2 text-left text-sm", value === o.id ? "border-primary bg-primary-soft font-semibold" : "border-border/70")}>{o.text}{!silent && value === o.id && <span className={cn("ml-2 text-xs font-bold", o.right ? "text-success-strong" : "text-destructive")}>{o.right ? "✓ Right" : "Try another"}</span>}</button>)}</div></fieldset>;
  return (
    <div className="rounded-xl border bg-card p-3 text-sm" data-observations>
      <p className="font-bold text-navy">Observations</p>
      <div className="mt-2 rounded-lg border p-3" data-obs="bp">
        <p className="font-semibold">Blood pressure</p>
        {taken.sys !== undefined && <p className="mt-1" data-bp-reading>You measured {taken.sys}/{taken.dia} mmHg.</p>}
        {taken.bpRecorded && <p className="mt-1" data-bp-recorded>{v.bp.recorded}</p>}
        {!measuring && <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" onClick={() => setMeasuring(true)}>{taken.sys !== undefined ? "Measure again" : "Measure now"}</Button>{!taken.bpRecorded && <Button size="sm" variant="outline" onClick={() => onChange({ ...taken, bpRecorded: true })}>Review the recorded reading</Button>}</div>}
        {measuring && <div data-bp-measure>
          <p className="mt-2 text-muted-foreground">{v.bp.arm}</p>
          <Choice legend={`How do you position ${obj}?`} options={v.bp.positions} value={taken.position} onPick={(id) => onChange({ ...taken, position: id })} />
          <Choice legend="Which cuff?" options={v.bp.cuffs} value={taken.cuff} onPick={(id) => onChange({ ...taken, cuff: id })} />
          {taken.position && taken.cuff && <div className="mt-3"><KorotkoffTrainer hideAnswer={silent} fixed={{ id: c.id, label: c.patient.name, systolic: v.bp.systolic, diastolic: v.bp.diastolic, heartRate: v.bp.heartRate }} onReading={(r) => { onChange({ ...taken, sys: r.sys, dia: r.dia }); }} /></div>}
          {!silent && tech?.measured && <p className={cn("mt-2 font-semibold", tech.reading ? "text-success-strong" : "text-destructive")} data-bp-feedback>{tech.reading ? `Within 4 mmHg of ${poss} true reading.` : `More than 4 mmHg out. The true reading is ${tech.actual}.`}</p>}
          {!silent && <details className="mt-3"><summary className="cursor-pointer font-semibold text-primary">Show me how</summary><div className="mt-2"><TechniqueCards ids={["seated"]} /></div></details>}
          <Button className="mt-3" size="sm" variant="ghost" onClick={() => setMeasuring(false)}>Done</Button>
        </div>}
      </div>
      <div className="mt-2 rounded-lg border p-3" data-obs="body">
        <p className="font-semibold">Height and weight</p>
        {taken.body ? <p className="mt-1" data-body-result>{v.body.weightKg} kg · {v.body.heightM.toFixed(2)} m · BMI {bmi(v.body)}</p> : <Button className="mt-2" size="sm" variant="outline" onClick={() => onChange({ ...taken, body: true })}>Weigh and measure</Button>}
      </div>
    </div>
  );
}

/**
 * Coached mode as a clinic visit, one screen at a time: read the record, call the patient in, then one
 * consultation stage per screen, then the decision. Less on screen at once; each screen has one thing to do.
 */
export function CoachedFlow({ c, record, image, stages, picks, onPick, voice, first, silent, startAt, onRepeat, observations, onObservations, children }: { c: PathwayCase; record?: PatientRecord; image?: string; stages: CoachStage[]; picks: string[]; onPick: (item: CoachItem) => void; voice: PatientVoice; /** The first decision of the case: the visit starts with the record and the patient coming in. */ first: boolean; /** Assessment: the coach is silent, every part is open, and the learner decides when to move on. */ silent?: boolean; /** The part to open on (assessment, for a later decision). */ startAt?: number; onRepeat?: (item: CoachItem) => void; observations?: ObservationsTaken; onObservations?: (o: ObservationsTaken) => void; children: ReactNode }) {
  const states = stages.map((s) => stageState(s, picks));
  const firstOpen = states.findIndex((s) => !s.complete);
  const fresh = first && !stages.some((s) => s.bank.some((i) => picks.includes(i.id)));
  const [step, setStep] = useState<Step>(() => (fresh ? (record ? "record" : "arrive") : silent ? Math.min(startAt ?? 0, Math.max(stages.length - 1, 0)) : firstOpen === -1 ? "decide" : firstOpen));
  const top = useRef<HTMLDivElement>(null);
  const [showRecord, setShowRecord] = useState(false);
  const [showObs, setShowObs] = useState(false);
  const go = (s: Step) => { setStep(s); setShowRecord(false); setShowObs(false); top.current?.scrollIntoView?.({ block: "start" }); top.current?.focus(); };
  const soundSwitch = voice.allowed && <Button size="sm" variant="outline" aria-pressed={voice.sound} onClick={voice.toggle} data-patient-sound={voice.sound ? "on" : "off"}>{voice.sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}{voice.sound ? "Patient voice on" : "Patient voice off"}</Button>;
  const volumeControl = voice.allowed && voice.sound && <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">Volume<input type="range" aria-label="Patient voice volume" min={0} max={1} step={0.1} value={voice.volume} onChange={(e) => voice.setVolume(Number(e.target.value))} className="w-24" /></label>;
  const names = [...(first && record ? ["Record"] : []), ...(first ? ["Patient arrives"] : []), ...stages.map((s) => s.title), "Decision"];
  const offset = (first && record ? 1 : 0) + (first ? 1 : 0);
  const index = step === "record" ? 0 : step === "arrive" ? offset - 1 : step === "decide" ? names.length - 1 : offset + step;

  return (
    <section data-coached-block data-coach-step={typeof step === "number" ? stages[step]!.id : step}>
      <div ref={top} tabIndex={-1} className="flex flex-wrap items-center justify-between gap-2 outline-none">
        <p className="text-sm font-bold text-navy" data-coach-progress>Step {index + 1} of {names.length} · {names[index]}</p>
        <div className="flex flex-wrap gap-2">{step !== "record" && step !== "arrive" && record && <Button size="sm" variant="ghost" aria-expanded={showRecord} onClick={() => setShowRecord((v) => !v)}><FileText aria-hidden />{showRecord ? "Hide record" : "Patient record"}</Button>}{typeof step === "number" && onObservations && visitObservations[c.id] && <Button size="sm" variant="ghost" aria-expanded={showObs} onClick={() => setShowObs((v) => !v)}><Activity aria-hidden />{showObs ? "Hide observations" : "Observations"}</Button>}{step !== "record" && soundSwitch}{step !== "record" && volumeControl}</div>
        {step !== "record" && voice.allowed && <p className="w-full text-right text-[11px] text-muted-foreground" data-voice-label>AI-generated voice · draft, pending clinical review</p>}
      </div>
      {!silent && typeof step === "number" && (() => { const asked = stages.flatMap((st) => st.bank).filter((i) => picks.includes(i.id)); const keys = stages.flatMap((st) => st.bank).filter((i) => i.kind === "key"); return <p className="mt-1 text-xs font-semibold text-muted-foreground" data-coach-tally>Key questions found: {asked.filter((i) => i.kind === "key").length} of {keys.length} · Questions asked: {asked.length}</p>; })()}
      <div className="mt-2 flex gap-1" aria-hidden>{names.map((n, i) => <span key={n} className={cn("h-1.5 flex-1 rounded-full", i < index ? "bg-success" : i === index ? "bg-primary" : "bg-muted")} />)}</div>
      {showRecord && record && <div className="mt-3"><PatientRecordView c={c} record={record} /></div>}
      {showObs && onObservations && typeof step === "number" && <div className="mt-3"><ObservationsPanel c={c} silent={silent} taken={observations ?? {}} onChange={onObservations} /></div>}

      {step === "record" && record && <div className="mt-4 space-y-4">
        <p className="flex flex-wrap items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-bold text-navy" data-appointment><span className="rounded-full bg-card px-2 py-0.5">{record.appointment.time}</span>{c.patient.name}, {c.patient.age} · {record.appointment.reason}<span className="ml-auto font-normal text-muted-foreground">In the waiting room</span></p>
        <PatientRecordView c={c} record={record} />
        <Button size="lg" onClick={() => { go("arrive"); voice.play(`case:${c.id}`, c.opening); }}><DoorOpen aria-hidden />Call the patient in</Button>
      </div>}

      {step === "arrive" && <div className="mt-4 space-y-4" data-patient-arrives>
        <div className="overflow-hidden rounded-xl border bg-card sm:flex">
          {image && <div className="relative sm:w-2/5"><img src={image} alt={`AI-generated portrait of a fictional patient, age ${c.patient.age}`} className="aspect-[3/2] h-full w-full object-cover" /><AiImageLabel /></div>}
          <div className="flex flex-1 flex-col justify-center p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{c.patient.name} sits down and says</p>
            <p className="mt-2 text-xl font-bold leading-snug text-navy">“{c.opening}”</p>
            <ListenButton clipId={`case:${c.id}`} text={c.opening} label="Hear it again" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">{record && <Button variant="ghost" onClick={() => go("record")}><ArrowLeft aria-hidden />Back to the record</Button>}<Button size="lg" onClick={() => go(silent ? 0 : firstOpen === -1 ? "decide" : firstOpen)}>Start the consultation<ArrowRight aria-hidden /></Button></div>
      </div>}

      {typeof step === "number" && (() => { const st = states[step]!; const next = step + 1 < stages.length ? stages[step + 1]! : undefined; return (
        <div className="mt-2">
          {silent && stages.length > 1 && <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Consultation parts">{stages.map((s, i) => <Button key={s.id} role="tab" size="sm" aria-selected={i === step} variant={i === step ? "default" : "outline"} onClick={() => go(i)}>Part {i + 1}</Button>)}</div>}
          <CoachedConsultation single silent={silent} onRepeat={onRepeat} voice={voice} c={c} stages={[stages[step]!]} picks={picks} onPick={onPick} />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {step === 0 && !silent && <Button variant="ghost" onClick={() => go("arrive")}><ArrowLeft aria-hidden />Back</Button>}{step > 0 && !silent && <Button variant="ghost" onClick={() => go(step - 1)}><ArrowLeft aria-hidden />Back: {stages[step - 1]!.title}</Button>}
            {silent ? <>{next && <Button variant="outline" onClick={() => go(step + 1)}>Part {step + 2}<ArrowRight aria-hidden /></Button>}<Button size="lg" onClick={() => go("decide")}>Go to the decision<ArrowRight aria-hidden /></Button></> : st.complete ? <Button size="lg" onClick={() => go(next ? step + 1 : "decide")}>{next ? `Next: ${next.title}` : "Go to the decision"}<ArrowRight aria-hidden /></Button> : <span className="text-xs text-muted-foreground">Find the key question to move on.</span>}
          </div>
        </div>); })()}

      {step === "decide" && <div className="mt-4 space-y-3">
        {children}
        {stages.length > 0 && <Button variant="ghost" onClick={() => go(stages.length - 1)}><ArrowLeft aria-hidden />Back to the consultation</Button>}
      </div>}
    </section>
  );
}
