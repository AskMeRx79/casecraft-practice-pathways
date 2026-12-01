import { useEffect, useRef, useState } from "react";
import { Pause, Volume2 } from "lucide-react";
import { useOptionalApp } from "@/lib/store";
import { isEducatorView } from "@/lib/topics";
import { AI_VOICE_LABEL, VOICE_RELEASE, clipUrl, getClip } from "@/lib/voice";
import { DraftBadge } from "./Topics";
import { Button } from "./ui/button";

const SPEEDS = [1, 1.25, 0.75];

/**
 * Plays a bundled AI voice clip. Renders nothing unless the clip exists, its source text still matches
 * `text` exactly (fail safe: never play out-of-date audio), and the viewer may see it (released, or educator view).
 * No autoplay; the on-screen text is the transcript.
 */
export function ListenButton({ clipId, text, label = "Listen", compact }: { clipId: string; text: string; label?: string; /** Icon-only replay; the AI-voice label is shown once elsewhere on the screen. */ compact?: boolean }) {
  const app = useOptionalApp();
  const clip = getClip(clipId);
  const url = clip ? clipUrl(clip) : undefined;
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0);
  useEffect(() => () => { audio.current?.pause(); }, []);
  const draft = VOICE_RELEASE.status === "draft";
  if (!clip || !url || clip.matches !== text) return null;
  if (!app || (draft && !isEducatorView(app.state.role))) return null;

  const toggle = () => {
    if (!audio.current) {
      audio.current = new Audio(url);
      audio.current.onended = () => setPlaying(false);
    }
    const a = audio.current;
    a.playbackRate = SPEEDS[speed];
    a.volume = storedVolume();
    if (playing) { a.pause(); setPlaying(false); }
    else { void a.play()?.catch(() => setPlaying(false)); setPlaying(true); }
  };
  const nextSpeed = () => { const s = (speed + 1) % SPEEDS.length; setSpeed(s); if (audio.current) audio.current.playbackRate = SPEEDS[s]; };

  if (compact) return <Button type="button" size="sm" variant="ghost" className="shrink-0" aria-label={playing ? "Pause" : label} aria-pressed={playing} onClick={toggle} data-listen={clipId}>{playing ? <Pause aria-hidden /> : <Volume2 aria-hidden />}</Button>;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2" data-listen={clipId}>
      <Button type="button" size="sm" variant="outline" aria-pressed={playing} onClick={toggle}>
        {playing ? <Pause aria-hidden /> : <Volume2 aria-hidden />}{playing ? "Pause" : label}
      </Button>
      <Button type="button" size="sm" variant="outline" className="bg-card text-navy" aria-label={`Playback speed ${SPEEDS[speed]}×`} onClick={nextSpeed}>{SPEEDS[speed]}×</Button>
      <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-navy" title={`Voice: ${clip.voice}`}>{AI_VOICE_LABEL}</span>
      {draft && <DraftBadge />}
    </div>
  );
}

const SOUND_KEY = "practicelab-patient-voice";
const VOLUME_KEY = "practicelab-patient-volume";
/** Voice volume, 0 to 1, remembered on this device. */
export const storedVolume = () => { try { const v = Number(localStorage.getItem(VOLUME_KEY) ?? "1"); return v >= 0 && v <= 1 ? v : 1; } catch { return 1; } };
/**
 * The patient's voice in a consultation: plays a clip in response to something the learner just did (a tap,
 * so browsers allow the sound). One clip at a time. Silent unless the clip exists, still matches the on-screen
 * text, the viewer may hear voices (released, or educator view) and the learner has not muted it.
 */
export function usePatientVoice() {
  const app = useOptionalApp();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== "off"; } catch { return true; } });
  useEffect(() => () => { audio.current?.pause(); }, []);
  const allowed = Boolean(app) && (VOICE_RELEASE.status !== "draft" || isEducatorView(app!.state.role));
  const urlFor = (clipId: string, text: string) => { const clip = getClip(clipId); return allowed && clip && clip.matches === text ? clipUrl(clip) : undefined; };
  const [volume, setVol] = useState(storedVolume);
  const setVolume = (v: number) => { setVol(v); if (audio.current) audio.current.volume = v; try { localStorage.setItem(VOLUME_KEY, String(v)); } catch { /* private mode */ } };
  const stop = () => { audio.current?.pause(); audio.current = null; };
  const play = (clipId: string, text: string) => {
    stop();
    const url = urlFor(clipId, text);
    if (!url || !sound) return false;
    try { const a = new Audio(url); a.volume = volume; audio.current = a; void a.play()?.catch(() => undefined); } catch { return false; }
    return true;
  };
  const toggle = () => { const next = !sound; if (!next) stop(); setSound(next); try { localStorage.setItem(SOUND_KEY, next ? "on" : "off"); } catch { /* private mode */ } };
  return { allowed, sound, toggle, play, stop, volume, setVolume, has: (clipId: string, text: string) => Boolean(urlFor(clipId, text)) };
}
export type PatientVoice = ReturnType<typeof usePatientVoice>;
