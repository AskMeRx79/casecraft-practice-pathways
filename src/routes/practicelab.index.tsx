import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, HeartPulse, Lock, Activity } from "lucide-react";
import { hypertensionCase } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, PageHeader, Pictogram, StatusChip } from "@/components/kit";
import { Button } from "@/components/ui/button";
import consult from "@/assets/consultation.jpg";

export const Route = createFileRoute("/practicelab/")({
  head: () => ({ meta: [
    { title: "PracticeLab cases – Flexylen" },
    { name: "description", content: "Realistic, fictional primary care cases where you learn by making decisions." },
    { property: "og:title", content: "PracticeLab cases – Flexylen" },
    { property: "og:description", content: "Learn by doing with branching primary care cases." },
  ] }),
  component: PracticeLab,
});

function PracticeLab() {
  const { state } = useApp();
  const started = state.revealed.length > 0;
  return (
    <div>
      <PageHeader eyebrow="PracticeLab" title="Practise the work, not the theory" intro="Each case is fictional. Gather information, commit to decisions and see what happens." />
      <div className="image-hero fade-up shadow-xl">
        <img src={consult} alt="Pharmacist consultation (illustrative)" width={1280} height={768} className="absolute inset-0 h-full w-full object-cover" />
        <div className="hero-overlay absolute inset-0" />
        <div className="relative max-w-xl p-6 text-navy-foreground sm:p-10 [&_h2]:text-navy-foreground">
          <div className="flex flex-wrap gap-1.5"><Chip tone="alert">Fictional</Chip><StatusChip status={hypertensionCase.status} /><Chip><Clock className="size-3" /> {hypertensionCase.minutes} min</Chip></div>
          <h2 className="mt-3 text-2xl font-extrabold">{hypertensionCase.title}</h2>
          <p className="mt-2 text-navy-muted">David, 62, attends for review. His clinic BP is above target — but is it really? Find out what's going on before you change anything.</p>
          <p className="mt-3 text-sm font-semibold">Competencies: Assessment · Clinical reasoning · Pharmacology · Monitoring · Safety-netting · Documentation</p>
          <Button asChild className="mt-5" size="lg"><Link to="/practicelab/hypertension">{state.caseCompletedAt ? "Review case" : started ? "Continue case" : "Start case"} <ArrowRight /></Link></Button>
          <p className="mt-4 text-xs text-navy-muted">Educational support, not a substitute for clinical judgement. Fictional case — no autonomous prescribing.</p>
        </div>
      </div>
      <h2 className="mb-3 mt-8 text-lg font-bold">Coming next in this pathway</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {[{ t: "Uncontrolled BP with suspected non-adherence", i: HeartPulse }, { t: "Hypertension in CKD stage 3", i: Activity }].map((c) => (
          <div key={c.t} className="card-surface flex items-center gap-3 p-4 opacity-80"><Pictogram icon={c.i} /><div className="flex-1"><p className="font-semibold text-navy">{c.t}</p><p className="text-xs text-muted-foreground">Unlocks after Hypertension Medication Review</p></div><Lock className="size-4 text-muted-foreground" /></div>
        ))}
      </div>
    </div>
  );
}
