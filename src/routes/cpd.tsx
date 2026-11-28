import { createFileRoute, Link } from "@tanstack/react-router";
import { FileCheck2, Printer, Wand2, Award, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { hypertensionCase, hypertensionCases, missions } from "@/lib/data";
import { useApp, bestAttempt } from "@/lib/store";
import { PageHeader, Panel, Chip, SafetyNote } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConsultationLearningCard, CPD_QUESTIONS } from "@/components/ConsultationLearningCard";

export const Route = createFileRoute("/cpd")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "CPD Record – Flexylen PracticeLab" },
    { name: "description", content: "Structured reflection and completion record from your PracticeLab learning." },
    { property: "og:title", content: "CPD Record – Flexylen PracticeLab" },
    { property: "og:description", content: "Reflect, record impact and export a completion record." },
  ] }),
  component: CPD,
});

const fields = [
  { k: "learned", q: "What did I learn?" },
  { k: "knowledge", q: "What knowledge did I update?" },
  { k: "differently", q: "What will I do differently?" },
  { k: "evidence", q: "How will I evidence impact?" },
] as const;

function CPD() {
  const { state, update } = useApp();
  const best = bestAttempt(state.attempts);
  const current = hypertensionCases.find(c=>c.id===state.activeCaseId) ?? hypertensionCases[0];
  const completedAt = state.cases[current.id]?.completedAt;
  const mission = missions.find(m=>m.caseId===current.id) ?? missions[0];
  const ms = state.missions[mission.id];
  const accredited = false;

  const generate = () => {
    const unsafe = current.decisions.filter((d) => d.options.find((o) => o.id === state.cases[current.id]?.decisions[d.id])?.quality === "unsafe").length;
    update((s) => ({ ...s, reflection: {
      learned: current.learning + (unsafe ? " I need to revisit the safety consequences of my decisions." : ""),
      knowledge: current.outcomes.join("; "),
      differently: `Apply ${current.outcomes[0].toLowerCase()} and document my reasoning in a supervised review.`,
      evidence: ms?.status === "applied" ? `Workplace mission applied: ${ms.impact}` : "Complete the postural symptoms workplace mission and record the impact.",
    } }), { type: "reflection_generated", detail: current.title });
    toast.success("Draft reflection generated — edit it to make it yours.");
  };

  return (
    <div>
      <PageHeader eyebrow="CPD Record" title="Reflect and record" intro="Generate a draft from your learning, then edit in your own words. Works offline.">
        <Button onClick={generate}><Wand2 /> Generate from my learning</Button>
      </PageHeader>
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Panel title="Structured reflection" icon={FileCheck2}>
          <div className="space-y-4">{fields.map((f) => (
            <label key={f.k} className="block text-sm font-semibold text-navy">{f.q}
              <Textarea className="mt-1" rows={3} value={state.reflection[f.k]} onChange={(e) => update((s) => ({ ...s, reflection: { ...s.reflection, [f.k]: e.target.value } }))} />
            </label>
          ))}</div>
          <p className="mt-3 text-xs text-muted-foreground">Do not include patient-identifiable information.</p>
        </Panel>
        <div className="space-y-5">
          <Panel title="Record details">
            <dl className="space-y-2 text-sm">
              {[["Completion date", completedAt ? new Date(completedAt).toLocaleDateString("en-GB") : "Not completed"], ["Estimated case time", `${current.minutes} minutes`], ["Assessment score", best ? `${Math.round(best.pct * 100)}% ${best.passed ? "(pass)" : "(not passed)"}` : "Not attempted"], ["Linked case", current.title], ["Linked mission", `${mission.title} – ${ms?.status === "applied" ? "applied" : "pending"}`]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b pb-2 last:border-0"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-semibold text-navy">{v}</dd></div>
              ))}
            </dl>
          </Panel>
          <div id="certificate" className="card-surface overflow-hidden">
            <div className="navy-band p-5 text-center"><Award className="mx-auto size-8" /><p className="mt-1 font-display text-lg font-extrabold">Completion record</p><p className="text-xs text-navy-muted">Flexylen PracticeLab</p></div>
            <div className="p-5 text-center">
              <p className="text-sm text-muted-foreground">This records that</p>{state.settings.learnerName.trim() ? <p className="font-display text-xl font-extrabold text-navy">{state.settings.learnerName.trim()}</p> : <p className="font-display text-xl font-extrabold text-muted-foreground">[Your name] <Link to="/profile" className="block text-xs font-semibold text-primary print:hidden">Add your name in Profile</Link></p>}
              <p className="text-sm text-muted-foreground">completed</p><p className="font-semibold text-navy">{current.title}</p>
              <p className="mt-2 text-xs text-muted-foreground">{completedAt ? new Date(completedAt).toLocaleDateString("en-GB", { dateStyle: "long" }) : "Pending completion"} · {best ? `${Math.round(best.pct * 100)}%` : "—"}</p>
              <div className="mt-3">{accredited ? <Chip tone="ok">Accredited</Chip> : <Chip tone="alert">Completion record – not formal accreditation</Chip>}</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => window.print()} disabled={!completedAt}><Printer /> Print / save PDF</Button><Button asChild variant="ghost"><Link to="/passport">Skills Passport</Link></Button></div>
          <SafetyNote />
        </div>
      </div>
      <FromConsultations />
    </div>
  );
}

function FromConsultations() {
  const { state, update } = useApp();
  const items = state.consultationLearning;
  const edit = (id: string, k: (typeof CPD_QUESTIONS)[number][0], v: string) =>
    update((s) => ({ ...s, consultationLearning: s.consultationLearning.map((l) => (l.id === id ? { ...l, cpd: { ...l.cpd, [k]: v } } : l)) }));
  const remove = (id: string, title: string) => {
    if (!window.confirm(`Delete “${title}” from your CPD record?`)) return;
    update((s) => ({ ...s, consultationLearning: s.consultationLearning.filter((l) => l.id !== id) }), { type: "consultation_learning_deleted", detail: title });
    toast.success("Deleted.");
  };

  return (
    <section className="mt-8" aria-labelledby="from-consultations">
      <h2 id="from-consultations" className="section-bar">From consultations</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Learning sent from the Flexylen Consultation Scribe: a draft reflection, knowledge-gap prompts and an anonymised teaching case. Stored only on this device.
      </p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Nothing yet. In the Consultation Scribe, generate learning after your notes and choose “Send to PracticeLab”.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {items.map((l) => (
            <details key={l.id} className="card-surface group p-5">
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
                <span className="font-display text-lg font-extrabold text-navy">{l.title}</span>
                <span className="text-xs text-muted-foreground">Imported {new Date(l.importedAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</span>
              </summary>
              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold text-navy">Reflection (edit into your own words)</h3>
                  {CPD_QUESTIONS.map(([k, q]) => (
                    <label key={k} className="block text-sm font-semibold text-navy">{q}
                      <Textarea className="mt-1" rows={3} value={l.cpd[k]} onChange={(e) => edit(l.id, k, e.target.value)} />
                    </label>
                  ))}
                  <Button variant="ghost" size="sm" className="text-destructive" onClick={() => remove(l.id, l.title)}><Trash2 /> Delete</Button>
                </div>
                <ConsultationLearningCard learning={l} showReflection={false} />
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
