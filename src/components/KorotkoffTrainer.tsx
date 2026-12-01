import { useEffect, useRef, useState } from "react";
import { Headphones, Play, Square, AudioLines } from "lucide-react";
import { useApp } from "@/lib/store";
import { isEducatorView } from "@/lib/topics";
import {
  KOROTKOFF_RELEASE, judge, korotkoffCases, korotkoffGovernance, korotkoffLinks, korotkoffSteps, nearest2, phaseInfo,
  phaseSound, plan, realRecording, type KorotkoffCase, type KPhase,
} from "@/lib/korotkoff";
import { Emphasis } from "./Emphasis";
import { GlossCard } from "./GlossCard";
import { DraftBadge } from "./Topics";
import { Button } from "./ui/button";
import { ListenButton } from "./ListenButton";
import { narrationText } from "@/lib/voice";

/** Visible to learners once released; always in the educator view (with the draft badge while draft). */
export const korotkoffVisible = (role: Parameters<typeof isEducatorView>[0], release = KOROTKOFF_RELEASE) => release.status === "approved" || isEducatorView(role);

type Mode = "practise" | "show";
type Plan = ReturnType<typeof plan>;

// ---- Sound: synthesised in the browser (no recordings). One soft thump + click per heartbeat. ----
export function noiseBuffer(ctx: BaseAudioContext) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
export function scheduleBeat(ctx: BaseAudioContext, noise: AudioBuffer, at: number, phase: "I" | "II" | "III" | "IV") {
  const s = phaseSound[phase];
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = s.cutoff;
  const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, at); out.gain.linearRampToValueAtTime(s.gain, at + 0.006); out.gain.exponentialRampToValueAtTime(0.0001, at + 0.17);
  lp.connect(out); out.connect(ctx.destination);
  const osc = ctx.createOscillator(); osc.frequency.setValueAtTime(95, at); osc.frequency.exponentialRampToValueAtTime(42, at + 0.12);
  osc.connect(lp); osc.start(at); osc.stop(at + 0.2);
  const click = ctx.createBufferSource(); click.buffer = noise;
  const cg = ctx.createGain(); cg.gain.setValueAtTime(s.gain * 0.5, at); cg.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
  click.connect(cg); cg.connect(lp); click.start(at); click.stop(at + 0.05);
  if (s.swish) {
    const sw = ctx.createBufferSource(); sw.buffer = noise;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 420; bp.Q.value = 0.8;
    const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, at); sg.gain.linearRampToValueAtTime(s.swish, at + 0.04); sg.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    sw.connect(bp); bp.connect(sg); sg.connect(ctx.destination); sw.start(at); sw.stop(at + 0.25);
  }
}
function startSound(p: Plan): AudioContext | null {
  const AC = typeof window !== "undefined" ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC) return null;
  try {
    const ctx = new AC();
    const noise = noiseBuffer(ctx);
    const t0 = ctx.currentTime + 0.05;
    for (const b of p.beats) if (b.phase !== "silent-above" && b.phase !== "silent-below") scheduleBeat(ctx, noise, t0 + b.t, b.phase);
    return ctx;
  } catch { return null; }
}

// ---- Gauge ----
function Gauge({ pressure }: { pressure: number }) {
  const max = 300, cx = 100, cy = 100, r = 78;
  const ang = (p: number) => ((135 + (Math.min(max, Math.max(0, p)) / max) * 270) * Math.PI) / 180;
  const pt = (p: number, rr: number) => [cx + rr * Math.cos(ang(p)), cy + rr * Math.sin(ang(p))];
  const [nx, ny] = pt(pressure, r - 12);
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`Cuff pressure ${Math.round(pressure)} mmHg`} className="mx-auto w-full max-w-[220px]">
      <circle cx={cx} cy={cy} r={r + 10} className="fill-card stroke-border" strokeWidth={2} />
      {Array.from({ length: 16 }, (_, i) => i * 20).map((p) => {
        const [x1, y1] = pt(p, r); const [x2, y2] = pt(p, p % 40 === 0 ? r - 9 : r - 5); const [lx, ly] = pt(p, r - 20);
        return <g key={p}><line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-navy" strokeWidth={p % 40 === 0 ? 2 : 1} />{p % 40 === 0 && <text x={lx} y={ly + 3} textAnchor="middle" className="fill-muted-foreground" fontSize={9}>{p}</text>}</g>;
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} className="stroke-destructive" strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={5} className="fill-navy" />
      <text x={cx} y={cy + 38} textAnchor="middle" className="fill-navy font-bold" fontSize={20}>{Math.round(pressure)}</text>
      <text x={cx} y={cy + 52} textAnchor="middle" className="fill-muted-foreground" fontSize={9}>mmHg</text>
    </svg>
  );
}

const fmt = (diff: number | undefined) => diff === undefined ? "not marked" : diff === 0 ? "spot on" : `${Math.abs(diff)} mmHg ${diff > 0 ? "high" : "low"}`;

/** Simulated manual BP: learners mark the first tap (systolic) and when the sounds stop (diastolic). */
export function KorotkoffTrainer({ fixed, onReading, hideAnswer }: { /** Embedded in a consultation: this patient only, controls only. */ fixed?: KorotkoffCase; onReading?: (r: { sys?: number; dia?: number }) => void; /** Assessment: show the learner their own reading, not the true one. */ hideAnswer?: boolean } = {}) {
  const { state } = useApp();
  const [patient, setPatient] = useState<KorotkoffCase>(fixed ?? korotkoffCases[0]);
  const [mode, setMode] = useState<Mode>("practise");
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [marks, setMarks] = useState<{ sys?: number; dia?: number }>({});
  const [done, setDone] = useState(false);
  const [noAudio, setNoAudio] = useState(false);
  const planRef = useRef<Plan>(plan(patient));
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const draft = korotkoffGovernance().status === "draft";

  const stop = (finished: boolean) => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    void ctxRef.current?.close().catch(() => undefined);
    ctxRef.current = null;
    setRunning(false);
    if (finished) setDone(true);
  };
  useEffect(() => () => stop(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  const play = () => {
    stop(false);
    const p = plan(patient);
    planRef.current = p;
    setMarks({}); setDone(false); setElapsed(0); setRunning(true);
    ctxRef.current = startSound(p);
    setNoAudio(!ctxRef.current);
    const started = Date.now();
    timerRef.current = setInterval(() => {
      const t = (Date.now() - started) / 1000;
      setElapsed(t);
      if (t >= p.duration) stop(true);
    }, 50);
  };
  const choose = (c: KorotkoffCase) => { stop(false); setPatient(c); planRef.current = plan(c); setMarks({}); setDone(false); setElapsed(0); };

  const p = planRef.current;
  const pressure = running || done ? p.pressureAt(elapsed) : p.start;
  const phase: KPhase | undefined = running ? (elapsed < 1.5 ? "silent-above" : (p.beats.findLast((b) => b.t <= elapsed)?.phase ?? "silent-above")) : undefined;
  const mark = (k: "sys" | "dia") => { const next = { ...marks, [k]: nearest2(pressure) }; setMarks(next); if (k === "dia") { stop(true); onReading?.(next); } };
  const sysJ = judge(patient.systolic, marks.sys), diaJ = judge(patient.diastolic, marks.dia);

  if (!korotkoffVisible(state.role)) return null;
  if (fixed) return (
    <div data-korotkoff="embedded">
      <p className="flex items-center gap-1 text-xs text-muted-foreground"><Headphones className="size-4" aria-hidden />Simulated sound. Mark the first tap, then when the sounds stop.</p>
      <div className="mt-2 grid items-center gap-4 sm:grid-cols-[200px_1fr]">
        <Gauge pressure={pressure} />
        <div className="space-y-2">
          {running ? <Button variant="outline" onClick={() => stop(true)}><Square aria-hidden />Stop</Button> : <Button onClick={play}><Play aria-hidden />{done ? "Measure again" : "Start deflating the cuff"}</Button>}
          <div className="grid gap-2 sm:grid-cols-2">
            <Button size="lg" variant="secondary" disabled={!running || marks.sys !== undefined} onClick={() => mark("sys")}>First tap: systolic</Button>
            <Button size="lg" variant="secondary" disabled={!running || marks.sys === undefined || marks.dia !== undefined} onClick={() => mark("dia")}>Sounds gone: diastolic</Button>
          </div>
          {noAudio && running && <p className="text-sm text-destructive">Sound is not available in this browser; the gauge still runs.</p>}
        </div>
      </div>
      {marks.sys !== undefined && marks.dia !== undefined && <p className="mt-3 rounded-lg border bg-card p-2 text-sm font-bold text-navy" data-korotkoff-result aria-live="polite">Your reading: {marks.sys}/{marks.dia} mmHg{!hideAnswer && ` · actual ${patient.systolic}/${patient.diastolic}`}</p>}
    </div>
  );
  return (
    <GlossCard color="blue" className="my-3" data-korotkoff>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xl font-bold">Manual BP: hear the Korotkoff sounds</h3>
        {draft && <DraftBadge />}
      </div>
      <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold" data-simulated-label>
        <AudioLines className="size-3" aria-hidden />Simulated sound, generated in the app. Real sounds are quieter and vary.
      </p>

      <h4 className="mt-4 font-semibold text-primary">What to do</h4>
      <ol className="ml-5 mt-1 list-decimal space-y-1 text-base">{korotkoffSteps.map((s) => <li key={s}><Emphasis text={s} /></li>)}</ol>
      <ListenButton clipId="technique:korotkoff" text={narrationText("Manual BP: hear the Korotkoff sounds", korotkoffSteps.map((s) => s.replaceAll("**", "")))} label="Listen to the steps" />

      <h4 className="mt-5 font-semibold text-primary">Now practise</h4>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><Headphones className="size-4" aria-hidden />Use headphones and turn the volume up.</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Choose a patient">
        {korotkoffCases.map((c) => <Button key={c.id} size="sm" variant={c.id === patient.id ? "default" : "outline"} aria-pressed={c.id === patient.id} onClick={() => choose(c)}>{c.label}</Button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Mode">
        <Button size="sm" variant={mode === "practise" ? "default" : "outline"} aria-pressed={mode === "practise"} onClick={() => setMode("practise")}>Practise: you mark it</Button>
        <Button size="sm" variant={mode === "show" ? "default" : "outline"} aria-pressed={mode === "show"} onClick={() => setMode("show")}>Show me the phases</Button>
      </div>

      <div className="mt-4 grid items-center gap-4 sm:grid-cols-[220px_1fr]">
        <Gauge pressure={pressure} />
        <div className="space-y-3">
          {running ? <Button variant="outline" onClick={() => stop(true)}><Square aria-hidden />Stop</Button>
            : <Button onClick={play}><Play aria-hidden />{done ? "Play again" : "Start deflating the cuff"}</Button>}
          {mode === "practise" && <div className="grid gap-2 sm:grid-cols-2">
            <Button size="lg" variant="secondary" disabled={!running || marks.sys !== undefined} onClick={() => mark("sys")}>First tap: systolic</Button>
            <Button size="lg" variant="secondary" disabled={!running || marks.sys === undefined || marks.dia !== undefined} onClick={() => mark("dia")}>Sounds gone: diastolic</Button>
          </div>}
          {mode === "show" && <div aria-live="polite" className="min-h-16 rounded-lg border bg-card p-3 text-sm" data-phase={phase ?? ""}>
            {phase ? <><p className="font-bold text-navy">{phaseInfo[phase].name}</p><p><Emphasis text={phaseInfo[phase].hear} /></p></> : <p className="text-muted-foreground">Press start and watch the phase change as the taps change.</p>}
          </div>}
          {noAudio && running && <p className="text-sm text-destructive">Sound is not available in this browser; the gauge still runs.</p>}
        </div>
      </div>

      {(done || (marks.sys !== undefined && marks.dia !== undefined)) && mode === "practise" && (
        <div className="mt-4 rounded-xl border bg-card p-3 text-sm" data-korotkoff-result aria-live="polite">
          <p className="font-bold text-navy">Your reading: {marks.sys ?? "—"}/{marks.dia ?? "—"} mmHg · actual {patient.systolic}/{patient.diastolic}</p>
          <ul className="mt-1 space-y-1">
            <li>Systolic: {fmt(sysJ.diff)} {sysJ.ok ? "✓ close" : ""}</li>
            <li>Diastolic: {fmt(diaJ.diff)} {diaJ.ok ? "✓ close" : ""}</li>
          </ul>
          <p className="mt-2 text-muted-foreground"><Emphasis text="Too high? You may have marked a sound before the first **clear** tap. Diastolic too high? Wait until the sounds **disappear** (phase V), not when they muffle (phase IV)." /></p>
        </div>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-primary">What you're listening for: the five phases</summary>
        <ul className="mt-2 space-y-1">{(["I", "II", "III", "IV", "silent-below"] as KPhase[]).map((k) => <li key={k}><span className="font-semibold">{phaseInfo[k].name}:</span> <Emphasis text={phaseInfo[k].hear} /></li>)}</ul>
        <p className="mt-2 text-muted-foreground">Phase bands here are approximate for teaching. Use phase IV for diastolic only if sounds go on to 0 mmHg (e.g. in pregnancy).</p>
      </details>

      <a href={realRecording.url} target="_blank" rel="noopener noreferrer" className="mt-3 block text-sm font-semibold text-primary underline">{realRecording.label}</a>
      <p className="mt-3 text-xs text-muted-foreground">Based on {korotkoffLinks.map((l, i) => <span key={l.url}>{i > 0 && " · "}<a href={l.url} target="_blank" rel="noopener noreferrer" className="underline">{l.label}</a></span>)}</p>
    </GlossCard>
  );
}
