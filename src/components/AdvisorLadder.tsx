import { useState } from "react";
import { Lightbulb, Stethoscope, UserRound, Sparkles, WifiOff, ShieldCheck, Send } from "lucide-react";
import { toast } from "sonner";
import { hintLadders, professions, sourceById, type HintLadder } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Pictogram, KindChip } from "./kit";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { cn } from "@/lib/utils";
import { MonographSheet } from "./MonographSheet";

const levels = [
  { n: 1, name: "AI Coach", icon: Lightbulb, blurb: "Guiding questions and escalating hints" },
  { n: 2, name: "AI Consultant", icon: Stethoscope, blurb: "Direct, evidence-grounded explanation" },
  { n: 3, name: "Human Advisor", icon: UserRound, blurb: "Ask a senior colleague (not emergency support)" },
];

export function AdvisorLadder({ decisionId, stepTitle, customLadder, caseTitle = "Hypertension Medication Review", caseContext, drugs = ["ramipril"] }: { decisionId: string; stepTitle: string; customLadder?: HintLadder; caseTitle?: string; caseContext?: string; drugs?: string[] }) {
  const { state, online, update } = useApp();
  const ladder = customLadder ?? hintLadders.find((h) => h.decisionId === decisionId) ?? hintLadders[0];
  const [drug, setDrug] = useState<string | null>(null);
  const [level, setLevel] = useState(1);
  const [hintsShown, setHintsShown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ thinking: "", wouldDo: "", unsure: "" });
  const prof = professions.find((p) => p.id === state.settings.profession) ?? professions[0];

  const go = (n: number) => {
    setLevel(n);
    update((s) => ({ ...s, advisorUse: [...s.advisorUse, { decisionId, level: n, at: new Date().toISOString() }] }), { type: "advisor_level", detail: `Level ${n} on ${stepTitle}` });
    if (n === 2 && online) { setLoading(true); setTimeout(() => setLoading(false), 700); }
  };

  const submit = () => {
    if (!form.thinking.trim() || !form.wouldDo.trim()) { toast.error("Please add what you think and what you would do."); return; }
    if (!online) return;
    update((s) => ({ ...s, threads: [{ id: `t${Date.now()}`, learner: "You", caseTitle, caseContext, decision: stepTitle, status: "pending", submitted: new Date().toISOString(), advisorTitle: prof.advisorTitle, ...form }, ...s.threads] }), { type: "advisor_query", detail: `Human advisor query on ${stepTitle}` });
    setForm({ thinking: "", wouldDo: "", unsure: "" });
    toast.success("Query added to the prototype advisor queue on this device.");
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">Pre-authored coach and consultant guidance · live AI not connected · human advisor queue is a local prototype.</p>
      <ol className="grid gap-2 sm:grid-cols-3" aria-label="Advisor ladder">
        {levels.map((l) => (
          <li key={l.n}>
            <button onClick={() => go(l.n)} aria-pressed={level === l.n} className={cn("flex h-full w-full items-start gap-2 rounded-xl border p-3 text-left transition-all", level === l.n ? "border-primary bg-primary-soft" : "hover:border-primary/50")}>
              <Pictogram icon={l.icon} tone="purple" className="size-8" />
              <span><span className="block text-[11px] font-bold uppercase tracking-wide text-primary">Level {l.n}</span><span className="block text-sm font-bold text-navy">{l.name}</span><span className="block text-xs text-muted-foreground">{l.blurb}</span></span>
            </button>
          </li>
        ))}
      </ol>

      {level === 1 && (
        <div className="space-y-3 fade-up">
          {!online && <OfflineNote text="Offline: pre-authored coaching prompts and tiered hints are available." />}
          <div className="rounded-lg border-l-4 border-reflection bg-reflection-soft p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary"><Sparkles className="size-3.5" /> Coach asks</p>
            {ladder.coachQuestions.map((q) => <p key={q} className="mb-1.5 text-sm font-semibold text-navy">“{q}”</p>)}
          </div>
          {ladder.hints.slice(0, hintsShown).map((h, i) => (
            <div key={h} className="rounded-xl border-l-4 border-reflection bg-reflection-soft p-3 text-sm fade-up"><span className="font-bold text-primary">Hint {i + 1}:</span> {h}</div>
          ))}
          {hintsShown < ladder.hints.length ? (
            <Button variant="outline" onClick={() => { setHintsShown((n) => n + 1); update((s) => s, { type: "hint", detail: `Hint ${hintsShown + 1} on ${stepTitle}` }); }}>Show hint {hintsShown + 1} of {ladder.hints.length}</Button>
          ) : <Button variant="link" className="px-0" onClick={() => go(2)}>Still stuck? Ask the AI Consultant →</Button>}
        </div>
      )}

      {level === 2 && (
        <div className="space-y-3 fade-up">
          {online ? <Chip tone="primary"><ShieldCheck className="size-3" /> Pre-authored explanation</Chip> : <OfflineNote text="Live AI is online-only when connected. Showing your pre-authored explanation." />}
          {loading ? (
            <div className="space-y-2" aria-busy><div className="h-3 w-full animate-pulse rounded bg-muted" /><div className="h-3 w-5/6 animate-pulse rounded bg-muted" /><div className="h-3 w-2/3 animate-pulse rounded bg-muted" /></div>
          ) : (
            <>
              <p className="rounded-lg border-l-4 border-reflection bg-reflection-soft p-4 text-sm leading-relaxed">{ladder.consultant.text}</p>
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Sources</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {ladder.consultant.sources.map((id, i) => { const s = sourceById(id); return (
                  <div key={id} className="rounded-xl border p-3 text-xs"><div className="mb-1 flex flex-wrap gap-1"><Chip tone="primary">[{i + 1}] {s.publisher}</Chip><KindChip source={s} /></div><p className="font-semibold text-navy">{s.title}</p><p className="text-muted-foreground">{s.version} · reviewed {s.lastReviewed}</p></div>
                ); })}
              </div>
              <p className="text-xs text-muted-foreground">AI explanations can be wrong. Verify against the source and use your own clinical judgement.</p>
              <div className="flex flex-wrap gap-2">{drugs.map(id => <Button key={id} variant="outline" size="sm" onClick={() => setDrug(id)}>Monograph: {id}</Button>)}</div>
            </>
          )}
        </div>
      )}

      {level === 3 && (
        <div className="space-y-3 fade-up">
          <p className="rounded-xl border border-destructive/30 bg-destructive-soft p-3 text-xs text-destructive">Educational advice only — <strong>not emergency or real-time clinical support</strong>. Do not include patient-identifiable information. For urgent concerns, follow your local clinical escalation route.</p>
          {!online && <OfflineNote text="Human advisor messaging is online only. Reconnect to send." />}
          <p className="text-sm">Your question goes to a <strong>{prof.advisorTitle}</strong> with the case context and your reasoning.</p>
          {(["thinking", "wouldDo", "unsure"] as const).map((k) => (
            <label key={k} className="block text-sm font-semibold text-navy">
              {{ thinking: "What I think is happening", wouldDo: "What I would do", unsure: "What I am unsure about" }[k]}
              <Textarea className="mt-1" rows={2} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            </label>
          ))}
          <Button onClick={submit} disabled={!online}><Send /> Send to advisor</Button>
        </div>
      )}
      <MonographSheet id={drug} onClose={() => setDrug(null)} />
    </div>
  );
}

function OfflineNote({ text }: { text: string }) {
  return <p className="flex items-center gap-2 rounded-lg bg-primary-soft p-2.5 text-xs font-semibold text-navy"><WifiOff className="size-3.5" />{text}</p>;
}
