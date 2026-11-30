import { useEffect, useState } from "react";
import { CalendarClock, DoorOpen, Timer } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import { CLINIC_SCENE_RELEASE, clock, type ClinicScene as Scene } from "@/lib/clinic-scene";
import { AiImageLabel } from "./AiImageLabel";
import { ListenButton } from "./ListenButton";
import { DraftBadge } from "./Topics";

/**
 * The opening of a case as a consultation: a clinic bar (session, time, room, soft timer), the patient in
 * front of you with their opening words as a speech bubble (and voice where a clip exists), and the known
 * facts laid out as a record summary.
 */
export function ClinicScene({ c, scene, image, line }: { c: PathwayCase; scene: Scene; image?: string; line: string }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => { const t = setInterval(() => setElapsed((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  const over = elapsed > scene.slotMinutes * 60;
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border bg-card" data-clinic-scene>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-navy px-4 py-2 text-xs font-semibold text-primary-foreground">
        <span className="inline-flex items-center gap-1"><CalendarClock className="size-4" aria-hidden />{scene.session} · {scene.time}</span>
        <span className="inline-flex items-center gap-1"><DoorOpen className="size-4" aria-hidden />{scene.room}</span>
        <span className="ml-auto inline-flex items-center gap-1" aria-label={`Consultation time ${clock(elapsed)} of a ${scene.slotMinutes}-minute appointment`} data-clinic-timer><Timer className="size-4" aria-hidden />{clock(elapsed)} <span className="font-normal opacity-80">/ {scene.slotMinutes}:00{over ? " · running over" : ""}</span></span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-primary-soft px-4 py-2 text-sm">
        <span className="font-bold text-navy">{c.patient.name}</span><span>{c.patient.age} years</span>{c.patient.sex !== "Adult" && <span>{c.patient.sex}</span>}
        <span className="rounded-full border bg-card px-2 py-0.5 text-xs font-semibold">Fictional patient</span>
        {CLINIC_SCENE_RELEASE.status === "draft" && <DraftBadge />}
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,220px)_1fr] sm:items-center">
        {image && <div className="relative"><img src={image} width={758} height={502} alt={`AI-generated portrait of a fictional patient, age ${c.patient.age}; family origin is not inferred from appearance`} className="aspect-[4/3] w-full rounded-xl object-cover" /><AiImageLabel /></div>}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.patient.name} sits down and says</p>
          <p className="relative mt-2 rounded-2xl rounded-tl-sm border bg-primary-soft p-4 text-lg font-semibold leading-snug text-navy" data-clinic-opening>“{line}”</p>
          <ListenButton clipId={`case:${c.id}`} text={line} label="Hear the patient" />
        </div>
      </div>
      <div className="border-t bg-muted/40 px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Record summary</p>
        <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div className="flex gap-2"><dt className="text-muted-foreground">Appointment</dt><dd className="font-semibold text-navy">{scene.booking}</dd></div>
          {c.initialFacts.map((f) => <div key={f.label} className="flex gap-2"><dt className="text-muted-foreground">{f.label}</dt><dd className="font-semibold text-navy">{f.value}</dd></div>)}
        </dl>
      </div>
    </div>
  );
}
