import { useState } from "react";
import { CalendarClock, CheckCircle2 } from "lucide-react";
import { recallPrompt as R } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Panel } from "./kit";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export function RecallCard() {
  const { state, update } = useApp();
  const [pick, setPick] = useState<number | null>(null);
  const base = state.recall.scheduledAt ?? state.caseCompletedAt;
  const due = base ? new Date(new Date(base).getTime() + R.dueInDays * 864e5) : null;
  const isDue = state.recall.status === "due" || (due && due <= new Date() && state.recall.status !== "completed");
  const status = state.recall.status === "completed" ? "completed" : isDue ? "due" : "scheduled";

  return (
    <Panel color={status === "completed" ? "emerald" : "gold"} title="Recall" icon={CalendarClock} action={<Chip tone={status === "completed" ? "ok" : status === "due" ? "warn" : "primary"}>{status === "completed" ? "Completed" : status === "due" ? "Due" : "Scheduled"}</Chip>}>
      {!base && <p className="text-sm text-muted-foreground">Complete the hypertension case to schedule a 7–14 day retrieval prompt.</p>}
      {base && status === "scheduled" && (
        <>
          <p className="text-sm text-muted-foreground">A follow-up question on the hypertension case is due on <strong className="text-navy">{due?.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</strong> (day {R.dueInDays}). Spacing helps it stick.</p>
          <Button variant="link" className="mt-1 px-0 text-xs" onClick={() => update((s) => ({ ...s, recall: { ...s.recall, status: "due" } }))}>Prototype: make due now</Button>
        </>
      )}
      {status === "due" && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-navy">{R.question}</p>
          {R.options.map((o, k) => <button key={o} onClick={() => setPick(k)} aria-pressed={pick === k} className={cn("w-full rounded-lg border p-2.5 text-left text-sm", pick === k ? "border-primary bg-primary-soft" : "hover:border-primary/60")}>{o}</button>)}
          <Button size="sm" disabled={pick === null} onClick={() => update((s) => ({ ...s, recall: { ...s.recall, status: "completed", answer: pick! } }), { type: "recall", detail: pick === R.correct ? "correct" : "incorrect" })}>Submit</Button>
        </div>
      )}
      {status === "completed" && (
        <p className="flex gap-2 text-sm"><CheckCircle2 className="size-4 shrink-0 text-primary" /><span><strong className="text-navy">{state.recall.answer === R.correct ? "Correct." : "Review this one."}</strong> {R.explanation}</span></p>
      )}
    </Panel>
  );
}
