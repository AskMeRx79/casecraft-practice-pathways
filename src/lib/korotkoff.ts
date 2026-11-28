// Korotkoff sounds trainer (released by the clinical lead 2026-11-28). A simulated manual BP reading: the cuff
// deflates at a steady rate and the app plays a synthesised "tap" on each heartbeat between systolic and
// diastolic, with the five Korotkoff phases. The sound is generated in the app (no third-party recordings),
// so there is no licence to manage; it is labelled as simulated. Technique summarised in our own words from
// the BIHS manual BP guidance and the AHA recommendations (Pickering et al. 2005); NICE NG136 1.1.2 says
// to measure manually by direct auscultation when the pulse is irregular.
import { releaseGovernance, type Governance, type ReleaseSwitch } from "./topics";

/**
 * RELEASE SWITCH for the Korotkoff trainer. While `{ status: "draft" }` learners never see it and the
 * educator view shows it with the draft badge. After clinical review, change this ONE value to
 * `{ status: "approved", on: "YYYY-MM-DD" }`.
 */
export const KOROTKOFF_RELEASE = { status: "approved", on: "2026-11-28" } as ReleaseSwitch;

export const KOROTKOFF_SOURCE = "BIHS manual blood pressure measurement poster; Pickering et al. 2005 (AHA recommendations for BP measurement); NICE NG136 1.1.2";
export const korotkoffGovernance = (release: ReleaseSwitch = KOROTKOFF_RELEASE): Governance => releaseGovernance(KOROTKOFF_SOURCE, release);

export const korotkoffLinks = [
  { label: "BIHS: manual blood pressure measurement poster", url: "https://bihs.org.uk/_userfiles/pages/files/bpmeasurementpostermanual2017.pdf" },
  { label: "Pickering et al. 2005: AHA recommendations for BP measurement (Circulation)", url: "https://doi.org/10.1161/01.CIR.0000154900.76284.F6" },
  { label: "NICE NG136 1.1.2: irregular pulse, measure manually", url: "https://www.nice.org.uk/guidance/ng136/chapter/Recommendations#measuring-blood-pressure" },
];
/** A real recording to hear after practising (external; not hosted by us). */
export const realRecording = { label: "Hear real Korotkoff sounds: annotated video", url: "https://media.ed.ac.uk/media/Korotkoff+Sounds+Annotated+Video/1_mds0ugmt" };

/** "What to do", one short action per step. */
export const korotkoffSteps: string[] = [
  "Feel the **radial pulse** and inflate the cuff until it **disappears**: that is your estimated systolic. Let the cuff down.",
  "Put the stethoscope **lightly over the brachial artery** at the inner elbow, below the cuff edge.",
  "Inflate to **20–30 mmHg above** the estimated systolic.",
  "Deflate **slowly: 2–3 mmHg per second**.",
  "**First clear tapping = systolic** (phase I). **Sounds disappear = diastolic** (phase V).",
  "Record to the **nearest 2 mmHg**; avoid rounding to 0 or 5.",
];

export type KPhase = "silent-above" | "I" | "II" | "III" | "IV" | "silent-below";
/** What you're listening for in each phase. */
export const phaseInfo: Record<KPhase, { name: string; hear: string }> = {
  "silent-above": { name: "Above systolic", hear: "Silence: the cuff has stopped the blood flow" },
  I: { name: "Phase I: systolic", hear: "First **clear, repetitive tapping**. Note the pressure: this is the **systolic**" },
  II: { name: "Phase II", hear: "Softer, **swishing** sounds" },
  III: { name: "Phase III", hear: "**Crisper, louder** taps again" },
  IV: { name: "Phase IV", hear: "Sounds become **muffled** and softer" },
  "silent-below": { name: "Phase V: diastolic", hear: "Sounds **disappear**. The pressure where they stop is the **diastolic**" },
};

export interface KorotkoffCase { id: string; label: string; systolic: number; diastolic: number; heartRate: number }
export const korotkoffCases: KorotkoffCase[] = [
  { id: "k1", label: "Patient 1", systolic: 148, diastolic: 92, heartRate: 72 },
  { id: "k2", label: "Patient 2", systolic: 132, diastolic: 84, heartRate: 64 },
  { id: "k3", label: "Patient 3", systolic: 164, diastolic: 98, heartRate: 80 },
];

export const DEFLATE_MMHG_PER_SEC = 2.5;
const LEAD_IN_SEC = 1.5;

/** Phase heard at a cuff pressure (approximate bands for teaching; phase V = disappearance = diastolic). */
export function phaseAt(p: number, c: Pick<KorotkoffCase, "systolic" | "diastolic">): KPhase {
  const { systolic: s, diastolic: d } = c;
  if (p > s) return "silent-above";
  if (p <= d) return "silent-below";
  if (p > s - 10) return "I";
  if (p > s - 25 && s - 25 > d + 8) return "II";
  if (p > d + 8) return "III";
  return "IV";
}

/** Start ~30 mmHg above systolic (rounded up to 10) and stop 10 below diastolic. */
export function plan(c: KorotkoffCase) {
  const start = Math.ceil((c.systolic + 30) / 10) * 10;
  const end = c.diastolic - 10;
  const duration = LEAD_IN_SEC + (start - end) / DEFLATE_MMHG_PER_SEC;
  const pressureAt = (t: number) => (t <= LEAD_IN_SEC ? start : Math.max(end, start - (t - LEAD_IN_SEC) * DEFLATE_MMHG_PER_SEC));
  const interval = 60 / c.heartRate;
  const beats: { t: number; pressure: number; phase: KPhase }[] = [];
  for (let t = LEAD_IN_SEC + interval / 2; t < duration; t += interval) {
    const pressure = pressureAt(t);
    beats.push({ t, pressure, phase: phaseAt(pressure, c) });
  }
  return { start, end, duration, pressureAt, beats };
}

/** Loudness and tone per audible phase, for the synthesiser. */
export const phaseSound: Record<"I" | "II" | "III" | "IV", { gain: number; cutoff: number; swish: number }> = {
  I: { gain: 0.55, cutoff: 900, swish: 0 },
  II: { gain: 0.32, cutoff: 700, swish: 0.35 },
  III: { gain: 0.7, cutoff: 1100, swish: 0 },
  IV: { gain: 0.25, cutoff: 260, swish: 0 },
};

/** Round to the nearest even number, as recorded on a manual reading. */
export const nearest2 = (p: number) => Math.round(p / 2) * 2;

/** Feedback on the learner's reading: within 4 mmHg counts as close for this exercise. */
export function judge(actual: number, heard: number | undefined) {
  if (heard === undefined) return { ok: false, diff: undefined as number | undefined };
  const diff = heard - actual;
  return { ok: Math.abs(diff) <= 4, diff };
}
