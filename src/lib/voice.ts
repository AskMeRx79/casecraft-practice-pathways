// AI voice clips (DRAFT pilot — pending clinical review). Generated once with ElevenLabs from the exact
// on-screen text and bundled with the site: no API key on the website, no cost per play, works offline.
// Every clip records the on-screen text it was made from (`matches`); a test fails if that text changes
// without the clip being regenerated, so learners never hear an out-of-date version.
// Voices are ElevenLabs library voices chosen by the patient's age and sex only (never ethnicity; family
// origin comes from the history). Not a copy of any real patient or clinician.
import { releaseGovernance, type Governance, type ReleaseSwitch } from "./topics";
import { generatedClips } from "./voice-clips-generated";
import { dialogueClips } from "./voice-clips-dialogue";
import { coachClips } from "./voice-clips-coach";

/**
 * RELEASE SWITCH for all voice clips. While `{ status: "draft" }` learners never hear them and the educator
 * view shows the Listen buttons with the draft badge. After review, set `{ status: "approved", on: "YYYY-MM-DD" }`.
 */
export const VOICE_RELEASE = { status: "draft" } as ReleaseSwitch;
export const voiceGovernance = (release: ReleaseSwitch = VOICE_RELEASE): Governance => releaseGovernance("ElevenLabs AI voice, generated from the on-screen text", release);
export const AI_VOICE_LABEL = "AI-generated voice";

export interface VoiceClip {
  id: string;
  kind: "patient" | "narration";
  /** The exact on-screen text this clip was generated from. */
  matches: string;
  /** Text sent to the voice model when it differs from `matches` (e.g. spelling out "NG136"). */
  spoken?: string;
  file: string;
  voice: string;
  model: string;
  generated: string;
}

const files = import.meta.glob<string>("../assets/voice/*.mp3", { eager: true, query: "?url", import: "default" });
export const clipUrl = (c: VoiceClip): string | undefined => files[`../assets/voice/${c.file}`];

const patient = (id: string, file: string, voice: string, matches: string): VoiceClip =>
  ({ id, kind: "patient", matches, file, voice, model: "eleven_v4", generated: "2026-11-28" });

export const voiceClips: VoiceClip[] = [
  patient("case:lipids-cholesterol-high", "lipids-e.mp3", "Clare (calm, friendly 50+ woman)", "The health check letter says my cholesterol is high. Do I need a statin?"),
  patient("case:lipids-starting-statin", "lipids-f.mp3", "Peter (mature Northern British man)", "We talked about diet and walking. My risk is still 14%. Should I take the statin?"),
  patient("case:lipids-statin-intolerance", "lipids-g.mp3", "Beatrice (mature British woman)", "Every statin makes my legs ache. I don’t want to try another one."),
  patient("case:lipids-familial-hypercholesterolaemia", "lipids-h.mp3", "Florence (British woman, 30–45)", "My dad had a heart attack at 48. The nurse said my cholesterol is very high."),
  patient("case:lipids-hiv-interactions", "lipids-i.mp3", "Mark (English man, about 45)", "My HIV clinic said to ask you about a statin. I already take a lot of tablets."),
  patient("case:lipids-ezetimibe-bempedoic", "lipids-j.mp3", "Tom (senior British man)", "I’ve tried everything the cardiologist suggested. My cholesterol still isn’t where you want it."),
  {
    id: "technique:seated", kind: "narration", file: "technique-seated.mp3", voice: "Kay (warm British e-learning narrator)", model: "eleven_v4", generated: "2026-11-28",
    matches: "Seated BP: set up a reliable reading | Explain the check and allow quiet rest, commonly about 5 minutes. | Use a validated device and manufacturer-sized cuff on the bare upper arm. | Support back and arm at heart level, feet flat and legs uncrossed. | Avoid talking; repeat and record readings using NG136 clinic sequence.",
    spoken: "Seated blood pressure: set up a reliable reading. One. Explain the check and allow quiet rest, commonly about five minutes. Two. Use a validated device and a manufacturer-sized cuff on the bare upper arm. Three. Support the back and arm at heart level, feet flat and legs uncrossed. Four. Avoid talking. Repeat and record the readings using the NICE N G one three six clinic sequence.",
  },
  ...generatedClips,
  ...dialogueClips,
  ...coachClips,
];

/** The text a narration clip must match: the card title and its steps. */
export const narrationText = (title: string, steps: string[]) => [title, ...steps].join(" | ");

/** What a monograph narration reads: the Quick View (name, class, mechanism, each section's key point, safety essentials). */
export function monographNarration(d: { name: string; drugClass: string; mechanism: string; sections: { key: string; title: string; points: string[] }[] }) {
  const safety = d.sections.find((s) => s.key === "safety");
  return [
    `${d.name}. ${d.drugClass}.`, d.mechanism,
    ...d.sections.filter((s) => s.key !== "mechanism" && s.key !== "safety").map((s) => `${s.title}: ${s.points[0]}`),
    ...(safety ? [`Safety essentials: ${safety.points.join(" ")}`] : []),
  ].join(" | ");
}

/** Make on-screen text easier to say: symbols, BP fractions and guideline codes. Used only for `spoken`. */
export function toSpoken(text: string) {
  return text
    .replaceAll(" | ", ". ").replaceAll("..", ".")
    .replaceAll("/hour", " per hour").replaceAll("morning/evening", "morning and evening").replaceAll(" = ", " means ")
    .replace(/\bphase I\b/g, "phase one").replace(/\bphase V\b/g, "phase five")
    .replace(/repeat a >(\d+) mmHg difference/g, "if they differ by more than $1 mmHg, repeat")
    .replace(/(\d+)\/(\d+)(?= ?mmHg|\b)/g, "$1 over $2")
    .replace(/≤ ?(\d+(?:\.\d+)?)/g, "$1 or below").replaceAll("≥", "at least ").replaceAll(" / ", " and ").replaceAll("<", "below ").replaceAll(">", "more than ")
    .replaceAll("mmHg", "millimetres of mercury").replaceAll("mmol/L", "millimoles per litre").replaceAll("mg/mmol", "milligrams per millimole")
    .replace(/\bNG(\d)(\d)(\d)\b/g, "N G $1 $2 $3").replace(/\bTA(\d+)\b/g, "T A $1")
    .replaceAll("e.g.", "for example").replaceAll("i.e.", "that is").replaceAll("~", "about ").replaceAll("–", " to ").replaceAll("/", " or ");
}
export const getClip = (id: string) => voiceClips.find((c) => c.id === id);
