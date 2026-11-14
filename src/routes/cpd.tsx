import { createFileRoute, Link } from "@tanstack/react-router";
import { FileCheck2, Printer, Wand2, Award } from "lucide-react";
import { toast } from "sonner";
import { hypertensionCase, missions } from "@/lib/data";
import { useApp, bestAttempt } from "@/lib/store";
import { PageHeader, Panel, Chip, SafetyNote } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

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
  const mission = missions[0];
  const ms = state.missions[mission.id];
  const accredited = false;

  const generate = () => {
    const unsafe = hypertensionCase.decisions.filter((d) => d.options.find((o) => o.id === state.decisions[d.id])?.quality === "unsafe").length;
    update((s) => ({ ...s, reflection: {
      learned: "Clinic BP alone can overstate control; home readings and postural symptoms changed my whole plan for David." + (unsafe ? " I initially chose an unsafe escalation and saw the falls consequence." : ""),
      knowledge: "Updated: NICE HBPM target <135/85; tamsulosin as a cause of postural hypotension; NSAID + ACE inhibitor renal risk and 1–2 week U&E recheck.",
      differently: "Ask every hypertension review patient about dizziness on standing, measure standing BP where appropriate and reconcile OTC/hospital-started medicines.",
      evidence: ms?.status === "applied" ? `Workplace mission applied: ${ms.impact}` : "Complete the postural symptoms workplace mission and record the impact.",
    } }), { type: "reflection_generated", detail: hypertensionCase.title });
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
              {[["Completion date", state.caseCompletedAt ? new Date(state.caseCompletedAt).toLocaleDateString("en-GB") : "Not completed"], ["Learning time", "45 min (case 25 · assessment 10 · reflection 10)"], ["Assessment score", best ? `${Math.round(best.pct * 100)}% ${best.passed ? "(pass)" : "(not passed)"}` : "Not attempted"], ["Linked case", hypertensionCase.title], ["Linked mission", `${mission.title} – ${ms?.status === "applied" ? "applied" : "pending"}`]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 border-b pb-2 last:border-0"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-semibold text-navy">{v}</dd></div>
              ))}
            </dl>
          </Panel>
          <div id="certificate" className="card-surface overflow-hidden">
            <div className="navy-band p-5 text-center"><Award className="mx-auto size-8" /><p className="mt-1 font-display text-lg font-extrabold">Completion record</p><p className="text-xs text-navy-muted">Flexylen PracticeLab</p></div>
            <div className="p-5 text-center">
              <p className="text-sm text-muted-foreground">This records that</p><p className="font-display text-xl font-extrabold text-navy">Amara Okafor</p>
              <p className="text-sm text-muted-foreground">completed</p><p className="font-semibold text-navy">{hypertensionCase.title}</p>
              <p className="mt-2 text-xs text-muted-foreground">{state.caseCompletedAt ? new Date(state.caseCompletedAt).toLocaleDateString("en-GB", { dateStyle: "long" }) : "Pending completion"} · {best ? `${Math.round(best.pct * 100)}%` : "—"}</p>
              <div className="mt-3">{accredited ? <Chip tone="ok">Accredited</Chip> : <Chip tone="alert">Completion record – not formal accreditation</Chip>}</div>
            </div>
          </div>
          <div className="flex gap-2"><Button variant="outline" onClick={() => window.print()} disabled={!state.caseCompletedAt}><Printer /> Print / save PDF</Button><Button asChild variant="ghost"><Link to="/passport">Skills Passport</Link></Button></div>
          <SafetyNote />
        </div>
      </div>
    </div>
  );
}
