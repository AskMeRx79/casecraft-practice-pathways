import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Target, ShieldAlert, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { missions, type Mission } from "@/lib/data";
import { useApp, type MissionState } from "@/lib/store";
import { Chip, PageHeader, Panel } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/missions")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Workplace Missions – Flexylen PracticeLab" },
    { name: "description", content: "Apply what you practised in real clinics and evidence the impact." },
    { property: "og:title", content: "Workplace Missions – Flexylen PracticeLab" },
    { property: "og:description", content: "Real-world application tasks after each case." },
  ] }),
  component: Missions,
});

const label = { pending: "Pending", applied: "Applied", not_yet: "Not yet", na: "Not applicable" };

function Missions() {
  return (
    <div>
      <PageHeader eyebrow="Missions" title="Take it into practice" intro="Each case ends with a real-world task. Tell us if you applied it and what changed." />
      <p className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive"><ShieldAlert className="mt-0.5 size-4 shrink-0" />Never record patient-identifiable information (names, dates of birth, NHS numbers, addresses). Describe your practice, not the patient.</p>
      <div className="space-y-5">{missions.map((m) => <MissionCard key={m.id} m={m} />)}</div>
      <Button asChild className="mt-6"><Link to="/cpd">Write CPD reflection <ArrowRight /></Link></Button>
    </div>
  );
}

const PII = /\b(\d{3}\s?\d{3}\s?\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|mr\.?|mrs\.?|ms\.?|miss)\b/i;

function MissionCard({ m }: { m: Mission }) {
  const { state, update } = useApp();
  const cur: MissionState = state.missions[m.id] ?? { status: "pending" };
  const [choice, setChoice] = useState<MissionState["status"]>(cur.status);
  const [reflection, setReflection] = useState(cur.reflection ?? "");
  const [impact, setImpact] = useState(cur.impact ?? "");
  const save = () => {
    if (choice === "applied" && (!reflection.trim() || !impact.trim())) { toast.error("Add a short reflection and impact statement."); return; }
    if (PII.test(reflection + " " + impact)) { toast.error("This looks like it may contain patient-identifiable details. Please remove them."); return; }
    update((s) => ({ ...s, missions: { ...s.missions, [m.id]: { status: choice, reflection, impact, at: new Date().toISOString() } } }), { type: "mission", detail: `${m.id}: ${choice}` });
    toast.success("Mission updated");
  };
  return (
    <Panel color="emerald" title={m.title} icon={Target} action={<Chip tone={cur.status === "applied" ? "ok" : cur.status === "pending" ? "warn" : "default"}>{label[cur.status]}</Chip>}>
      <p className="text-navy">{m.task}</p>
      <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Did you apply this?">
        {(["applied", "not_yet", "na"] as const).map((k) => <Button key={k} role="radio" aria-checked={choice === k} variant={choice === k ? "default" : "outline"} size="sm" onClick={() => setChoice(k)}>{k === "applied" ? "Yes, applied" : label[k]}</Button>)}
      </div>
      {choice === "applied" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 fade-up">
          <label className="text-sm font-semibold text-navy">Short reflection<Textarea className="mt-1" rows={3} value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="What did you do and what did you notice?" /></label>
          <label className="text-sm font-semibold text-navy">Impact<Textarea className="mt-1" rows={3} value={impact} onChange={(e) => setImpact(e.target.value)} placeholder="What changed for the patient, team or your practice?" /></label>
        </div>
      )}
      <Button className="mt-4" size="sm" onClick={save} disabled={choice === "pending"}>Save</Button>
    </Panel>
  );
}
