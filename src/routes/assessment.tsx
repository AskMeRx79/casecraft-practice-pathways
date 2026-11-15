import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { assessmentQuestions as Q, PASS_THRESHOLD, scoreAttempt } from "@/lib/data";
import { useApp, bestAttempt } from "@/lib/store";
import { Bar, Chip, PageHeader, Panel } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { MonographSheet } from "@/components/MonographSheet";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/assessment")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Hypertension assessment – Flexylen" },
    { name: "description", content: "Five-question applied assessment for the Hypertension Medication Review case." },
    { property: "og:title", content: "Hypertension assessment – Flexylen" },
    { property: "og:description", content: "Pharmacology, monitoring, safety and a transfer scenario." },
  ] }),
  component: Assessment,
});

function Assessment() {
  const { state, update } = useApp();
  const [drug, setDrug] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof scoreAttempt> | null>(null);
  const q = Q[i];
  const best = bestAttempt(state.attempts);

  const submit = () => { if (pick === null) return; setAnswers([...answers, pick]); setSubmitted(true); update((s) => s, { type: "quiz_answer", detail: `${q.id}: ${pick === q.correct ? "correct" : "incorrect"}` }); };
  const next = () => {
    if (i + 1 < Q.length) { setI(i + 1); setPick(null); setSubmitted(false); return; }
    const r = scoreAttempt(answers);
    setResult(r);
    update((s) => ({ ...s, attempts: [...s.attempts, { answers, pct: r.pct, passed: r.passed, at: new Date().toISOString() }], recall: r.passed && s.recall.status === "scheduled" && !s.recall.scheduledAt ? { status: "scheduled", scheduledAt: new Date().toISOString() } : s.recall }), { type: "assessment", detail: `Score ${r.correct}/${r.total}` });
  };
  const retry = () => { setI(0); setAnswers([]); setPick(null); setSubmitted(false); setResult(null); };

  if (result) return (
    <div className="mx-auto max-w-2xl">
      <Panel color={result.passed ? "emerald" : "gold"}>
        <div className="text-center">
          <p className="section-bar">Assessment result</p>
          <p className="mt-2 font-display text-5xl font-extrabold text-navy">{Math.round(result.pct * 100)}%</p>
          <p className="mt-1 text-muted-foreground">{result.correct} of {result.total} correct · pass mark {PASS_THRESHOLD * 100}%</p>
          <div className="mt-3">{result.passed ? <Chip tone="ok">Passed – saved to Skills Passport</Chip> : <Chip tone="alert">Not yet passed</Chip>}</div>
        </div>
        <ul className="mt-5 space-y-2">
          {Q.map((qq, k) => <li key={qq.id} className="flex gap-2 text-sm">{answers[k] === qq.correct ? <CheckCircle2 className="size-4 shrink-0 text-success-strong" /> : <XCircle className="size-4 shrink-0 text-destructive" />}<span><strong className="text-navy">{qq.domain}:</strong> {qq.explanation}</span></li>)}
        </ul>
        <Button variant="outline" className="mt-4" onClick={() => setDrug("ramipril")}>Review Ramipril monograph</Button>
        <MonographSheet id={drug} onClose={() => setDrug(null)} />
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {result.passed ? <Button asChild><Link to="/missions">Get your workplace mission <ArrowRight /></Link></Button> : null}
          <Button variant="outline" onClick={retry}><RotateCcw /> {result.passed ? "Retake" : "Retry with feedback"}</Button>
        </div>
      </Panel>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="Hypertension Medication Review" title="Check your learning" intro="Five questions, including one new scenario. You'll see an explanation after each answer. Works offline.">
        {best && <Chip tone="primary">Best so far {Math.round(best.pct * 100)}%</Chip>}
      </PageHeader>
      <div className="mb-4 flex items-center gap-3 text-sm font-semibold text-navy"><span>Question {i + 1} of {Q.length}</span><div className="flex-1"><Bar value={(i / Q.length) * 100} label="Assessment progress" /></div></div>
      <Panel color="gold" key={q.id}>
        <div className="flex flex-wrap gap-1.5"><Chip tone="primary">{q.domain}</Chip>{q.transfer && <Chip tone="navy"><Sparkles className="size-3" /> Transfer scenario</Chip>}</div>
        <h2 className="mt-3 text-lg font-bold">{q.stem}</h2>
        <div className="mt-4 space-y-2" role="radiogroup">
          {q.options.map((o, k) => (
            <button key={o} role="radio" aria-checked={pick === k} disabled={submitted} onClick={() => setPick(k)} className={cn("w-full rounded-xl border p-3 text-left text-sm font-semibold text-navy transition-all",
              !submitted && pick === k && "border-primary bg-primary-soft", !submitted && pick !== k && "hover:border-primary/60",
              submitted && k === q.correct && "border-success bg-success-soft", submitted && pick === k && k !== q.correct && "border-destructive bg-destructive-soft")}>{o}</button>
          ))}
        </div>
        {submitted && <div className={cn("mt-4 rounded-xl p-3 text-sm fade-up", pick === q.correct ? "bg-success-soft" : "bg-destructive-soft")}><strong className={pick === q.correct ? "text-success-strong" : "text-destructive"}>{pick === q.correct ? "Correct." : "Not quite."}</strong> {q.explanation}</div>}
        {submitted && <Button className="mt-3" variant="outline" onClick={() => setDrug("ramipril")}>Open related drug monograph</Button>}
        <MonographSheet id={drug} onClose={() => setDrug(null)} />
        <div className="mt-4">{submitted ? <Button onClick={next}>{i + 1 < Q.length ? "Next question" : "See result"} <ArrowRight /></Button> : <Button onClick={submit} disabled={pick === null}>Submit answer</Button>}</div>
      </Panel>
    </div>
  );
}
