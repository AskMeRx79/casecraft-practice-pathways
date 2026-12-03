import { useState } from "react";
import { CheckCircle2, Lightbulb, Lock, MinusCircle } from "lucide-react";
import type { PathwayCase } from "@/lib/data";
import { learnMore, neutralAnswer, stageState, type CoachItem, type CoachStage } from "@/lib/assessment-pilot";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { ListenButton, type PatientVoice } from "./ListenButton";

/**
 * Coached mode: the consultation as stages. Each stage offers a bank of things to ask or check; every pick
 * gets an immediate response. A stage is complete when its key question is found, and the next one opens.
 * Anything said to the patient is answered in her own words (and voice), whether or not it was a helpful
 * question, so the sound never gives the answer away. Checks and results stay as on-screen findings.
 */
export function CoachedConsultation({ c, stages, picks, onPick, voice, single, silent, onRepeat }: { c: PathwayCase; stages: CoachStage[]; picks: string[]; onPick: (item: CoachItem) => void; voice?: PatientVoice; /** One stage on its own screen: the caller shows progress and the way on. */ single?: boolean; /** Assessment: the coach says nothing. Answers are shown plainly, and a question can be asked again. */ silent?: boolean; onRepeat?: (item: CoachItem) => void }) {
  const [hint, setHint] = useState<string | null>(null);
  const states = stages.map((s) => stageState(s, picks));
  const currentIndex = states.findIndex((s) => !s.complete);
  const allDone = currentIndex === -1;
  return (
    <div className="mt-4 space-y-3" data-coached>
      {!single && <ol className="flex flex-wrap gap-2 text-xs" aria-label="Consultation stages">
        {stages.map((s, i) => <li key={s.id} aria-current={i === currentIndex ? "step" : undefined} className={cn("rounded-full border px-3 py-1 font-semibold", states[i]!.complete ? "border-success bg-success-soft text-success-strong" : i === currentIndex ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground")}>{states[i]!.complete ? "✓ " : ""}{s.title}</li>)}
      </ol>}
      {stages.map((stage, i) => {
        const st = states[i]!;
        const locked = !allDone && i > currentIndex;
        const active = i === currentIndex;
        if (locked) return <div key={stage.id} className="flex items-center gap-2 rounded-xl border border-dashed p-3 text-sm text-muted-foreground" data-coach-stage={stage.id} data-stage-state="locked"><Lock className="size-4" aria-hidden />{stage.title}: opens when you finish the stage above</div>;
        return (
          <section key={stage.id} className={cn("rounded-xl border bg-card p-4", active && !silent && "border-primary ring-1 ring-primary/30")} aria-label={stage.title} data-coach-stage={stage.id} data-stage-state={silent ? "open" : st.complete ? "complete" : "active"}>
            <h3 className="flex items-center gap-2 text-lg font-bold">{st.complete && !silent && <CheckCircle2 className="size-5 text-success-strong" aria-hidden />}{stage.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{stage.intro}</p>
            <div className="mt-3 grid gap-2">
              {stage.bank.filter((item) => !item.after).flatMap((item) => [item, ...stage.bank.filter((f) => f.after === item.id && picks.includes(item.id))]).map((item) => {
                const done = picks.includes(item.id);
                // The coach quotes the case finding only where the item has no reply or plain result of its own
                const finding = item.say || item.result ? undefined : item.actionId ? c.actions.find((a) => a.id === item.actionId)?.finding : undefined;
                return (
                  <div key={item.id} data-coach-item={item.id} data-item-kind={done && !silent ? item.kind : undefined} data-asked={done ? "yes" : undefined} data-follow-up={item.after ? "yes" : undefined} className={cn(item.after && !done && "rounded-lg border-l-4 border-primary pl-2")}>
                    {item.after && !done && <p className="mb-1 text-xs font-bold uppercase tracking-wide text-primary" aria-live="polite">New question you can ask</p>}
                    <Button variant="outline" disabled={done && !silent} aria-label={done && silent ? `Ask again: ${item.label}` : undefined} onClick={() => { if (done) onRepeat?.(item); else onPick(item); if (item.say) voice?.play(`coach:${c.id}:${item.id}`, item.say); }} className={cn("h-auto w-full justify-start whitespace-normal rounded-lg border-border/70 p-3 text-left font-medium shadow-none", hint === stage.id && item.kind === "key" && !done && !silent && "border-primary ring-2 ring-primary/50", done && silent && "text-muted-foreground", done && !silent && "bg-muted/40 text-navy disabled:opacity-100")}>{done && <CheckCircle2 className={cn("size-4 shrink-0", !silent && "text-success-strong")} aria-hidden />}{item.label}</Button>
                    {done && item.say && <div className="mt-1 flex items-start gap-1 rounded-2xl rounded-tl-sm border bg-card p-3" data-patient-reply={item.id}><p className="flex-1 text-sm font-semibold text-navy">“{item.say}”</p><ListenButton compact clipId={`coach:${c.id}:${item.id}`} text={item.say} label="Hear it again" /></div>}
                    {done && (Boolean(item.result) || (silent && !item.say)) && <p aria-live="polite" className="mt-1 rounded-lg border bg-card p-3 text-sm" data-neutral-result={item.id}><span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Result</span>{item.result ?? neutralAnswer(c, item)}</p>}
                    {done && !silent && <div aria-live="polite" className={cn("mt-1 rounded-lg border-l-4 p-3 text-sm", item.kind === "key" ? "border-success bg-success-soft" : item.kind === "useful" ? "border-primary bg-primary-soft" : "border-warning bg-warning-soft")}>
                      <p className="flex items-center gap-2 font-bold text-navy">{item.kind === "distractor" ? <MinusCircle className="size-4" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}{item.kind === "key" ? "Key question" : item.kind === "useful" ? "Useful" : "Not helpful here"}</p>
                      <details className="mt-1" data-coach-why><summary className="cursor-pointer text-sm font-semibold text-primary">Why</summary>{finding && <p className="mt-1"><span className="font-semibold">You find: </span>{finding}</p>}<p className="mt-1">{item.response}</p>{(() => { const fallback = learnMore[c.id]?.[0]; const srcs = item.ref ? ([] as { title: string; source: string; url: string }[]).concat(item.ref) : fallback ? [fallback] : []; return srcs.length && item.kind !== "distractor" ? <p className="mt-1 text-xs text-muted-foreground" data-coach-source>{srcs.length > 1 ? "Sources" : "Source"}: {srcs.map((src, n) => <span key={src.url + n}>{n > 0 && "; "}<a className="font-semibold text-primary underline" href={src.url} target="_blank" rel="noreferrer">{src.title}</a> · {src.source}</span>)}</p> : null; })()}</details>
                    </div>}
                  </div>);
              })}
            </div>
            {active && !silent && st.unhelpful >= 2 && hint !== stage.id && <Button className="mt-3" size="sm" variant="ghost" onClick={() => setHint(stage.id)}><Lightbulb aria-hidden />Show me the key question</Button>}
            {st.complete && !silent && <p className="mt-3 text-sm font-semibold text-success-strong" data-stage-done>Stage complete{st.unhelpful ? `, with ${st.unhelpful} unhelpful ${st.unhelpful === 1 ? "pick" : "picks"}` : ""}.{single ? "" : i === stages.length - 1 ? " Now answer the question below." : " The next stage is open."}</p>}
          </section>);
      })}
    </div>
  );
}
