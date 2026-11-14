import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Stethoscope, Pill, Activity, FlaskConical, History, BookOpen, LifeBuoy, HardDriveDownload, Lock, CheckCircle2, AlertTriangle, CircleDot, NotebookPen, ArrowRight, RotateCcw, UserRound } from "lucide-react";
import { hypertensionCase as C, sourceById, type ActionCategory } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Panel, Pictogram, SafetyNote } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EvidenceDrawer } from "@/components/EvidenceDrawer";
import { AdvisorLadder } from "@/components/AdvisorLadder";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import consult from "@/assets/consultation.jpg";

export const Route = createFileRoute("/practicelab/hypertension")({
  head: () => ({ meta: [
    { title: "Hypertension Medication Review – PracticeLab" },
    { name: "description", content: "Interactive fictional case: review David's hypertension medicines, make decisions and see consequences." },
    { property: "og:title", content: "Hypertension Medication Review – PracticeLab" },
    { property: "og:description", content: "Learn by doing: a branching hypertension review case for primary care pharmacists." },
  ] }),
  component: CasePage,
});

const cats: { id: ActionCategory; icon: typeof Pill }[] = [
  { id: "Ask", icon: MessageCircle }, { id: "Examine", icon: Stethoscope }, { id: "Check Medicines", icon: Pill },
  { id: "Check Observations", icon: Activity }, { id: "Check Results", icon: FlaskConical }, { id: "Review History", icon: History },
];

function CasePage() {
  const { state, update, online } = useApp();
  const [cat, setCat] = useState<ActionCategory>("Ask");
  const [selected, setSelected] = useState<string | null>(null);
  const [justCommitted, setJustCommitted] = useState<string | null>(null);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const transcriptEnd = useRef<HTMLDivElement>(null);

  const revealed = C.actions.filter((a) => state.revealed.includes(a.id));
  const pendingDecision = C.decisions.find((d) => !state.decisions[d.id]);
  const shownDecision = justCommitted ? C.decisions.find((d) => d.id === justCommitted)! : pendingDecision;
  const done = !pendingDecision && !justCommitted;
  const decidedCount = Object.keys(state.decisions).length;
  const stepIdx = done ? 4 : decidedCount > 0 ? decidedCount + 1 : revealed.length >= 2 ? 1 : 0;
  const downloaded = !!state.downloads["pack-htn"];

  useEffect(() => { transcriptEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [state.revealed.length]);
  useEffect(() => { if (done && !state.caseCompletedAt) update((s) => ({ ...s, caseCompletedAt: new Date().toISOString() }), { type: "case_completed", detail: C.title }); }, [done, state.caseCompletedAt, update]);

  const reveal = (id: string, label: string) => {
    if (state.revealed.includes(id)) return;
    update((s) => ({ ...s, revealed: [...s.revealed, id] }), { type: "action", detail: label });
  };
  const commit = () => {
    if (!selected || !pendingDecision) return;
    update((s) => ({ ...s, decisions: { ...s.decisions, [pendingDecision.id]: selected } }), { type: "decision", detail: `${pendingDecision.id} → ${selected}` });
    setJustCommitted(pendingDecision.id); setSelected(null);
  };
  const restart = () => update((s) => ({ ...s, revealed: [], decisions: {}, caseCompletedAt: undefined }), { type: "case_restart", detail: C.title });

  const contextLabel = shownDecision ? C.steps.find((s) => s.decisionId === shownDecision.id)?.title ?? "Case" : "Debrief";

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4 fade-up">
        <div>
          <div className="flex flex-wrap gap-1.5"><Chip tone="alert">Fictional case</Chip><Chip tone="primary">PracticeLab · {C.minutes} min</Chip></div>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{C.title}</h1>
          <SafetyNote className="mt-1" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip tone={downloaded ? "ok" : "default"}><HardDriveDownload className="size-3" /> {downloaded ? "Saved offline" : "Not downloaded"}</Chip>
          <Button variant="outline" onClick={() => setEvidenceOpen(true)}><BookOpen /> Evidence</Button>
          <Button onClick={() => setAdvisorOpen(true)}><LifeBuoy /> Advisor</Button>
        </div>
      </div>

      <ol className="mb-6 grid grid-cols-5 gap-1.5" aria-label="Case progress">
        {C.steps.map((s, i) => (
          <li key={s.id} className="text-center">
            <div className={cn("h-1.5 rounded-full transition-colors", i < stepIdx ? "bg-primary" : i === stepIdx ? "bg-primary/50" : "bg-muted")} />
            <span className={cn("mt-1.5 block text-[11px] font-semibold sm:text-xs", i <= stepIdx ? "text-navy" : "text-muted-foreground")} aria-current={i === stepIdx ? "step" : undefined}>{s.title}</span>
          </li>
        ))}
      </ol>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr_260px]">
        {/* Patient panel */}
        <aside className="space-y-4">
          <div className="card-surface overflow-hidden fade-up">
            <img src={consult} alt="Illustrative consultation photo (not David)" width={1280} height={768} className="aspect-[16/9] w-full object-cover" />
            <div className="p-4">
              <div className="flex items-center gap-3"><Pictogram icon={UserRound} /><div><p className="font-display font-bold text-navy">{C.patient.name}, {C.patient.age}</p><p className="text-xs text-muted-foreground">{C.patient.sex} · fictional patient</p></div></div>
              <p className="mt-3 text-sm text-muted-foreground">{C.patient.summary}</p>
            </div>
          </div>
          <Panel title="Known facts">
            <ul className="space-y-2 text-sm">
              {C.initialFacts.map((f) => <li key={f.label}><span className="block text-xs text-muted-foreground">{f.label}</span><span className="font-semibold text-navy">{f.value}</span></li>)}
              {revealed.map((a) => (
                <li key={a.id} className={cn("rounded-lg p-2 fade-up", a.flag === "alert" ? "bg-destructive-soft" : "bg-primary-soft/60")}>
                  <span className={cn("flex items-center gap-1 text-xs font-semibold", a.flag === "alert" ? "text-destructive" : "text-primary")}>{a.flag === "alert" && <AlertTriangle className="size-3" />}{a.category}</span>
                  <span className="text-navy">{a.finding}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="rounded-xl border border-dashed p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-navy"><Lock className="size-4 text-muted-foreground" /> Not yet requested</p>
            <p className="mt-1 text-muted-foreground">{C.actions.length - revealed.length} further pieces of information could be gathered. Use the actions to find out more.</p>
          </div>
        </aside>

        {/* Conversation + actions + decisions */}
        <div className="min-w-0 space-y-5">
          <Panel title="Consultation" icon={MessageCircle}>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1" aria-live="polite">
              <Bubble who="patient" text="Morning. The receptionist said you wanted to go through my blood pressure tablets?" />
              {revealed.flatMap((a) => a.transcript ? a.transcript.map((t, i) => <Bubble key={a.id + i} {...t} />) : [<p key={a.id} className="mx-auto w-fit rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground fade-up">{a.category}: {a.label}</p>])}
              <div ref={transcriptEnd} />
            </div>
            <div className="mt-4 border-t pt-4">
              <div role="tablist" aria-label="Available actions" className="flex gap-1.5 overflow-x-auto pb-1">
                {cats.map((c) => (
                  <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold", cat === c.id ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary")}>
                    <c.icon className="size-3.5" />{c.id}
                  </button>
                ))}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {C.actions.filter((a) => a.category === cat).map((a) => {
                  const r = state.revealed.includes(a.id);
                  return (
                    <button key={a.id} disabled={r || done} onClick={() => reveal(a.id, a.label)} className={cn("flex items-center gap-2 rounded-xl border p-3 text-left text-sm font-semibold transition-all", r ? "bg-muted text-muted-foreground" : "text-navy hover:-translate-y-0.5 hover:border-primary hover:shadow")}>
                      {r ? <CheckCircle2 className="size-4 text-primary" /> : <CircleDot className="size-4 text-primary" />}{a.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Panel>

          {shownDecision && (
            <section className={cn("card-surface border-2 p-5 fade-up", justCommitted ? "border-border" : "border-primary")} key={shownDecision.id}>
              <p className="text-xs font-bold uppercase tracking-widest text-primary">What would you do next?</p>
              <h2 className="mt-1 text-lg font-extrabold">{shownDecision.prompt}</h2>
              <p className="text-sm text-muted-foreground">{shownDecision.context}</p>
              <div className="mt-4 space-y-2" role="radiogroup">
                {shownDecision.options.map((o) => {
                  const chosen = justCommitted ? state.decisions[shownDecision.id] === o.id : selected === o.id;
                  const show = !!justCommitted;
                  return (
                    <button key={o.id} role="radio" aria-checked={chosen} disabled={show} onClick={() => setSelected(o.id)}
                      className={cn("w-full rounded-xl border p-3.5 text-left text-sm transition-all",
                        !show && chosen && "border-primary bg-primary-soft ring-2 ring-primary/30",
                        !show && !chosen && "hover:border-primary/60",
                        show && o.quality === "best" && "border-primary bg-primary-soft",
                        show && chosen && o.quality === "unsafe" && "border-destructive bg-destructive-soft",
                        show && !chosen && o.quality !== "best" && "opacity-60")}>
                      <span className="font-semibold text-navy">{o.text}</span>
                      {show && (chosen || o.quality === "best") && (
                        <span className="mt-2 block fade-up">
                          <span className={cn("text-xs font-bold uppercase", o.quality === "unsafe" ? "text-destructive" : "text-primary")}>{o.quality === "best" ? "Best option" : o.quality === "unsafe" ? "Unsafe – critical decision" : "Acceptable but not optimal"}</span>
                          <span className="block text-muted-foreground">{o.feedback}</span>
                          {chosen && <span className="mt-1 block font-semibold text-navy">Consequence: {o.consequence}</span>}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {justCommitted ? (
                  <Button onClick={() => setJustCommitted(null)}>Continue <ArrowRight /></Button>
                ) : (
                  <Button onClick={commit} disabled={!selected}>Commit decision</Button>
                )}
                <Button variant="ghost" onClick={() => setEvidenceOpen(true)}><BookOpen /> Check evidence</Button>
                {!justCommitted && <span className="text-xs text-muted-foreground">Feedback appears only after you commit.</span>}
              </div>
            </section>
          )}

          {done && <Debrief onRestart={restart} />}
        </div>

        {/* Notes */}
        <aside className="space-y-4">
          <Panel title="My notes" icon={NotebookPen}>
            <Textarea rows={8} value={state.notes} onChange={(e) => update((s) => ({ ...s, notes: e.target.value }))} placeholder="Working notes. Saved on this device." aria-label="Case notes" />
            <p className="mt-2 text-xs text-muted-foreground">Autosaved locally{online ? "" : " · will sync when online"}.</p>
          </Panel>
          <Panel>
            <p className="text-sm font-semibold text-navy">Stuck?</p>
            <p className="text-sm text-muted-foreground">The Advisor Ladder starts with guiding questions, not answers.</p>
            <Button variant="outline" className="mt-3 w-full" onClick={() => setAdvisorOpen(true)}><LifeBuoy /> Open Advisor</Button>
          </Panel>
        </aside>
      </div>

      <EvidenceDrawer open={evidenceOpen} onOpenChange={setEvidenceOpen} highlight={shownDecision?.evidence} context={`${C.title} – ${contextLabel}`} />
      <Sheet open={advisorOpen} onOpenChange={setAdvisorOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader><SheetTitle className="font-display text-navy">Advisor Ladder</SheetTitle><SheetDescription>Step: {contextLabel}</SheetDescription></SheetHeader>
          <div className="px-4 pb-6"><AdvisorLadder decisionId={shownDecision?.id ?? "d3"} stepTitle={contextLabel} /></div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Bubble({ who, text }: { who: "learner" | "patient"; text: string }) {
  return (
    <div className={cn("flex fade-up", who === "learner" && "justify-end")}>
      <p className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm", who === "learner" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted text-navy")}>
        <span className="block text-[10px] font-bold uppercase opacity-70">{who === "learner" ? "You" : "David"}</span>{text}
      </p>
    </div>
  );
}

function Debrief({ onRestart }: { onRestart: () => void }) {
  const { state } = useApp();
  const results = useMemo(() => C.decisions.map((d) => ({ d, o: d.options.find((o) => o.id === state.decisions[d.id])! })), [state.decisions]);
  const missedKey = C.actions.filter((a) => a.key && !state.revealed.includes(a.id));
  const opened = [...new Set(state.sourcesOpened.map((s) => s.id))];
  const unsafe = results.filter((r) => r.o?.quality === "unsafe").length;
  return (
    <section className="card-surface p-5 fade-up">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">Structured debrief</p>
      <h2 className="mt-1 text-xl font-extrabold">How your review went</h2>
      <div className="mt-4 space-y-2">
        {results.map(({ d, o }) => (
          <div key={d.id} className={cn("flex gap-3 rounded-xl border p-3", o?.quality === "unsafe" && "border-destructive/40 bg-destructive-soft")}>
            {o?.quality === "unsafe" ? <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" /> : <CheckCircle2 className={cn("mt-0.5 size-5 shrink-0", o?.quality === "best" ? "text-primary" : "text-warning")} />}
            <div className="text-sm"><p className="font-semibold text-navy">{d.prompt}</p><p className="text-muted-foreground">{o?.feedback}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-muted p-3 text-sm"><p className="font-semibold text-navy">Information gathering</p>
          {missedKey.length ? <><p className="text-muted-foreground">Key information you didn't request:</p><ul className="ml-4 list-disc">{missedKey.map((a) => <li key={a.id}>{a.label}</li>)}</ul></> : <p className="text-muted-foreground">You gathered all key information. Excellent assessment.</p>}
        </div>
        <div className="rounded-xl bg-muted p-3 text-sm"><p className="font-semibold text-navy">Evidence & support used</p>
          <p className="text-muted-foreground">{opened.length} sources opened{opened.length ? `: ${opened.map((id) => sourceById(id).publisher).join(", ")}` : ""}. {state.advisorUse.length} advisor interactions.</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border-l-4 border-primary bg-primary-soft/50 p-3 text-sm"><strong className="text-navy">Key learning:</strong> Treat the patient, not the clinic number. HBPM showed near-target BP; postural symptoms were driven by a recently started alpha-blocker and BP/renal function were affected by an OTC NSAID.{unsafe > 0 && <span className="mt-1 block font-semibold text-destructive">You made {unsafe} critical decision{unsafe > 1 ? "s" : ""}. Review the feedback above before the assessment.</span>}</div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button asChild><Link to="/assessment">Take the 5-question assessment <ArrowRight /></Link></Button>
        <Button variant="outline" onClick={onRestart}><RotateCcw /> Replay case</Button>
      </div>
    </section>
  );
}
