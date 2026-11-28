import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Award } from "lucide-react";
import { competencies, missions, hypertensionCases } from "@/lib/data";
import { useApp, bestAttempt } from "@/lib/store";
import { competencyScores } from "@/lib/passport";
import { Bar, PageHeader, Panel, Stat, Chip } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { CompetencyCard } from "@/components/GlossCard";
import { Slider } from "@/components/ui/slider";
import { RecallCard } from "@/components/RecallCard";
import { DevelopmentMap } from "@/components/Academy";

export const Route = createFileRoute("/passport")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Skills Passport – Flexylen PracticeLab" },
    { name: "description", content: "Competency evidence for Hypertension Medication Review." },
    { property: "og:title", content: "Skills Passport – Flexylen PracticeLab" },
    { property: "og:description", content: "Assessed competence and self-rated confidence, kept distinct." },
  ] }),
  component: Passport,
});

function Passport() {
  const { state, update } = useApp();
  const [editing, setEditing] = useState(false);
  const s = competencyScores(state);
  const best = bestAttempt(state.attempts);
  const applied = missions.filter((m) => state.missions[m.id]?.status === "applied").length;
  const reviews = state.threads.filter((t) => t.learner === "You" && t.status === "answered").length;
  return (
    <div>
      <PageHeader eyebrow="Skills Passport" title="Hypertension Medication Review" intro="Assessed competence comes from cases, assessments, missions and clinician review. Confidence is your own rating — we keep them separate." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Cases completed" value={hypertensionCases.filter(c => state.cases[c.id]?.completedAt).length + (state.caseCompletedAt ? 1 : 0)} />
        <Stat label="Best assessment" value={best ? `${Math.round(best.pct * 100)}%` : "—"} sub={best ? (best.passed ? "Passed" : "Below 80%") : "Not attempted"} />
        <Stat label="Missions evidenced" value={applied} />
        <Stat label="Clinician reviews" value={reviews} />
        <Stat label="Last assessed" value={<span className="text-lg">{best ? new Date(best.at).toLocaleDateString("en-GB") : "—"}</span>} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section><header className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">Competencies</h2><Button variant="ghost" size="sm" onClick={() => setEditing(!editing)}>{editing ? "Done" : "Rate my confidence"}</Button></header>
          <ul className="space-y-5">
            {competencies.map((c) => (
              <li key={c.id}><CompetencyCard achieved={s[c.id].score >= 80}>
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-navy">{c.name}</p><p className="text-xs text-muted-foreground">{c.description}</p></div><Chip>{s[c.id].evidence} evidence items</Chip></div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div><p className="mb-1 text-xs font-semibold text-primary">Assessed competence · {s[c.id].score}%</p><Bar tone={s[c.id].score >= 80 ? "success" : "primary"} value={s[c.id].score} label={`${c.name} assessed`} /></div>
                  <div><p className="mb-1 text-xs font-semibold text-muted-foreground">Self-rated confidence · {state.confidence[c.id] === undefined ? "not rated yet" : `${state.confidence[c.id]}%`}</p>
                    {editing ? <Slider value={[state.confidence[c.id]??0]} max={100} step={5} onValueChange={([v]) => update((st) => ({ ...st, confidence: { ...st.confidence, [c.id]: v } }))} aria-label={`${c.name} confidence`} /> : <Bar tone="muted" value={state.confidence[c.id]??0} label={`${c.name} confidence`} />}
                  </div>
                </div>
                {state.confidence[c.id] !== undefined && state.confidence[c.id] - s[c.id].score > 25 && <p className="mt-1 text-xs font-semibold text-destructive">Confidence is well ahead of assessed evidence — consider a PracticeLab case.</p>}
                {s[c.id].score < 80 && <Button asChild variant="link" size="sm" className="mt-2 px-0"><Link to="/monographs/$drugId" params={{drugId: "ramipril"}}>Review linked drug knowledge</Link></Button>}
              </CompetencyCard></li>
            ))}
          </ul>
        </section>
        <RecallCard />
      </div>
      <section className="mt-7"><h2 className="mb-3 text-2xl font-bold">Simulated prescribing evidence</h2><p className="mb-3 text-xs text-muted-foreground">Deterministic educational marking; real educator sign-off pending. Failed safety gates are never passed evidence.</p>{state.prescribingAttempts.length===0?<p>No prescribing attempts yet.</p>:state.prescribingAttempts.map((a,i)=><div key={`${a.at}-${i}`} className="flex flex-wrap items-center justify-between gap-2 border-b py-3"><div><strong>{hypertensionCases.find(c=>c.id===a.caseId)?.title}</strong><p className="text-xs text-muted-foreground">Attempt {i+1} · {a.result.pct}% · {a.result.critical.length} critical omissions · {a.at}</p></div><Chip tone={a.result.passed?'ok':'alert'}>{a.result.passed?'Safe training completion':'Not passed'}</Chip></div>)}</section><DevelopmentMap/>
    </div>
  );
}
