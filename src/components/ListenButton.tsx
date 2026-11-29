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
export function ListenButton({ clipId, text, label = "Listen" }: { clipId: string; text: string; label?: string }) {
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
    if (playing) { a.pause(); setPlaying(false); }
    else { void a.play()?.catch(() => setPlaying(false)); setPlaying(true); }
  };
  const nextSpeed = () => { const s = (speed + 1) % SPEEDS.length; setSpeed(s); if (audio.current) audio.current.playbackRate = SPEEDS[s]; };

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
