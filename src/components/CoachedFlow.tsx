import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, DoorOpen, FileText, FlaskConical, Pill, Volume2, VolumeX } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import { stageState, type CoachItem, type CoachStage, type PatientRecord } from "@/lib/assessment-pilot";
import { cn } from "@/lib/utils";
import { AiImageLabel } from "./AiImageLabel";
import { CoachedConsultation } from "./CoachedConsultation";
import { ListenButton, type PatientVoice } from "./ListenButton";
import { Button } from "./ui/button";

type Step = "record" | "arrive" | "decide" | number;
const recordTabs = [{ id: "medicines", label: "Medicines", Icon: Pill }, { id: "results", label: "Results", Icon: FlaskConical }, { id: "letters", label: "Letters", Icon: FileText }] as const;

/** The patient's record as the clinician sees it before the consultation: what is prescribed, recent results, letters. */
export function PatientRecordView({ c, record }: { c: PathwayCase; record: PatientRecord }) {
  const [tab, setTab] = useState<(typeof recordTabs)[number]["id"]>("medicines");
  return (
    <div className="rounded-xl border bg-card" data-patient-record>
      <div className="rounded-t-xl bg-navy px-4 py-3 text-primary-foreground">
        <p className="text-xs font-bold uppercase tracking-wide opacity-80">Patient record · fictional</p>
        <p className="text-lg font-bold">{c.patient.name} · {c.patient.age} · {c.patient.sex}</p>
        <p className="mt-1 text-sm opacity-90">{record.problems.join(" · ")}</p>
      </div>
      <div className="flex flex-wrap gap-2 border-b p-3" role="tablist" aria-label="Record sections">
        {recordTabs.map(({ id, label, Icon }) => <Button key={id} role="tab" size="sm" aria-selected={tab === id} variant={tab === id ? "default" : "ghost"} onClick={() => setTab(id)}><Icon aria-hidden />{label}</Button>)}
      </div>
      <div className="p-4 text-sm" role="tabpanel">
        {tab === "medicines" && <><p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Repeat prescriptions</p><ul className="divide-y">{record.medicines.map((m) => <li key={m.name} className="flex flex-wrap justify-between gap-2 py-2"><span className="font-semibold text-navy">{m.name}</span><span className="text-muted-foreground">{m.directions}</span></li>)}</ul><p className="mt-3 text-xs text-muted-foreground">{record.medicinesNote}</p></>}
        {tab === "results" && <ul className="space-y-3">{record.results.map((r) => <li key={r.when}><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{r.when}</p><p className="mt-1 font-semibold text-navy">{r.text}</p></li>)}</ul>}
        {tab === "letters" && <ul className="space-y-3">{record.letters.map((l) => <li key={l.from} className="rounded-lg border p-3"><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{l.from}</p><p className="mt-1">{l.summary}</p></li>)}</ul>}
      </div>
    </div>
  );
}

/**
 * Coached mode as a clinic visit, one screen at a time: read the record, call the patient in, then one
 * consultation stage per screen, then the decision. Less on screen at once; each screen has one thing to do.
 */
export function CoachedFlow({ c, record, image, stages, picks, onPick, voice, first, silent, startAt, onRepeat, children }: { c: PathwayCase; record?: PatientRecord; image?: string; stages: CoachStage[]; picks: string[]; onPick: (item: CoachItem) => void; voice: PatientVoice; /** The first decision of the case: the visit starts with the record and the patient coming in. */ first: boolean; /** Assessment: the coach is silent, every part is open, and the learner decides when to move on. */ silent?: boolean; /** The part to open on (assessment, for a later decision). */ startAt?: number; onRepeat?: (item: CoachItem) => void; children: ReactNode }) {
  const states = stages.map((s) => stageState(s, picks));
  const firstOpen = states.findIndex((s) => !s.complete);
  const fresh = first && !stages.some((s) => s.bank.some((i) => picks.includes(i.id)));
  const [step, setStep] = useState<Step>(() => (fresh ? (record ? "record" : "arrive") : silent ? Math.min(startAt ?? 0, Math.max(stages.length - 1, 0)) : firstOpen === -1 ? "decide" : firstOpen));
  const top = useRef<HTMLDivElement>(null);
  const [showRecord, setShowRecord] = useState(false);
  const go = (s: Step) => { setStep(s); setShowRecord(false); top.current?.scrollIntoView?.({ block: "start" }); top.current?.focus(); };
  const soundSwitch = voice.allowed && <Button size="sm" variant="outline" aria-pressed={voice.sound} onClick={voice.toggle} data-patient-sound={voice.sound ? "on" : "off"}>{voice.sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}{voice.sound ? "Patient voice on" : "Patient voice off"}</Button>;
  const volumeControl = voice.allowed && voice.sound && <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">Volume<input type="range" aria-label="Patient voice volume" min={0} max={1} step={0.1} value={voice.volume} onChange={(e) => voice.setVolume(Number(e.target.value))} className="w-24" /></label>;
  const names = [...(first && record ? ["Record"] : []), ...(first ? ["Patient arrives"] : []), ...stages.map((s) => s.title), "Decision"];
  const offset = (first && record ? 1 : 0) + (first ? 1 : 0);
  const index = step === "record" ? 0 : step === "arrive" ? offset - 1 : step === "decide" ? names.length - 1 : offset + step;

  return (
    <section data-coached-block data-coach-step={typeof step === "number" ? stages[step]!.id : step}>
      <div ref={top} tabIndex={-1} className="flex flex-wrap items-center justify-between gap-2 outline-none">
        <p className="text-sm font-bold text-navy" data-coach-progress>Step {index + 1} of {names.length} · {names[index]}</p>
        <div className="flex flex-wrap gap-2">{step !== "record" && step !== "arrive" && record && <Button size="sm" variant="ghost" aria-expanded={showRecord} onClick={() => setShowRecord((v) => !v)}><FileText aria-hidden />{showRecord ? "Hide record" : "Patient record"}</Button>}{step !== "record" && soundSwitch}{step !== "record" && volumeControl}</div>
        {step !== "record" && voice.allowed && <p className="w-full text-right text-[11px] text-muted-foreground" data-voice-label>AI-generated voice · draft, pending clinical review</p>}
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>{names.map((n, i) => <span key={n} className={cn("h-1.5 flex-1 rounded-full", i < index ? "bg-success" : i === index ? "bg-primary" : "bg-muted")} />)}</div>
      {showRecord && record && <div className="mt-3"><PatientRecordView c={c} record={record} /></div>}

      {step === "record" && record && <div className="mt-4 space-y-4">
        <p className="text-sm text-muted-foreground">Your next patient is in the waiting room. Look through the record first, as you would in clinic.</p>
        <PatientRecordView c={c} record={record} />
        <Button size="lg" onClick={() => { go("arrive"); voice.play(`case:${c.id}`, c.opening); }}><DoorOpen aria-hidden />Call the patient in</Button>
      </div>}

      {step === "arrive" && <div className="mt-4 space-y-4" data-patient-arrives>
        <div className="overflow-hidden rounded-xl border bg-card sm:flex">
          {image && <div className="relative sm:w-2/5"><img src={image} alt={`AI-generated portrait of a fictional patient, age ${c.patient.age}`} className="aspect-[3/2] h-full w-full object-cover" /><AiImageLabel /></div>}
          <div className="flex flex-1 flex-col justify-center p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{c.patient.name} sits down and says</p>
            <p className="mt-2 text-xl font-bold leading-snug text-navy">“{c.opening}”</p>
            <ListenButton clipId={`case:${c.id}`} text={c.opening} label="Hear her again" />
          </div>
        </div>
        <Button size="lg" onClick={() => go(silent ? 0 : firstOpen === -1 ? "decide" : firstOpen)}>Start the consultation<ArrowRight aria-hidden /></Button>
      </div>}

      {typeof step === "number" && (() => { const st = states[step]!; const next = step + 1 < stages.length ? stages[step + 1]! : undefined; return (
        <div className="mt-2">
          {silent && stages.length > 1 && <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Consultation parts">{stages.map((s, i) => <Button key={s.id} role="tab" size="sm" aria-selected={i === step} variant={i === step ? "default" : "outline"} onClick={() => go(i)}>Part {i + 1}</Button>)}</div>}
          <CoachedConsultation single silent={silent} onRepeat={onRepeat} voice={voice} c={c} stages={[stages[step]!]} picks={picks} onPick={onPick} />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {step > 0 && !silent && <Button variant="ghost" onClick={() => go(step - 1)}><ArrowLeft aria-hidden />{stages[step - 1]!.title}</Button>}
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
