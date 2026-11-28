import { CkdLearnPanel } from "@/components/CkdLearnPanel";
import { LunchtimeQuiz } from '@/components/LunchtimeQuiz';
import { LabRequestStudio } from '@/components/LabRequestStudio';
import { TechniqueLessons } from "@/components/ClinicalTechniqueCard";
import { KorotkoffTrainer } from "@/components/KorotkoffTrainer";
import { clinicalSources } from "@/lib/treatment-context";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Clock, Sparkles, BookOpen, GraduationCap } from "lucide-react";
import { learnResources, type LearnResource } from "@/lib/data";
import { Chip, PageHeader, Panel, Pictogram } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/learn")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Learn – Flexylen PracticeLab" },
    { name: "description", content: "Short Clinical Pearls, Refreshers and Applied CPD linked to what you want to get better at doing." },
    { property: "og:title", content: "Learn – Flexylen PracticeLab" },
    { property: "og:description", content: "What do you want to get better at doing?" },
  ] }),
  component: Learn,
});

const goals = [...new Set(learnResources.map((r) => r.goal))];
const icons = { "Clinical Pearl": Sparkles, "Clinical Refresher": BookOpen, "Applied CPD": GraduationCap };

function Learn() {
  const [goal, setGoal] = useState(goals[0]);
  const [open, setOpen] = useState<LearnResource | null>(null);
  
  return (
    <div>
      <PageHeader eyebrow="Learn" title="What do you want to get better at doing?" intro="Pick a skill. We'll suggest a short resource linked to your PracticeLab case." />
      <Tabs value={goal} onValueChange={(value) => { setGoal(value); setOpen(null); }}>
        <TabsList aria-label="Learning goals and physical examination" className="mb-6 h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0">
          {[...goals, "lunch", "studio", "lab"].map((value) => <TabsTrigger key={value} value={value} className="min-h-10 max-w-full whitespace-normal rounded-lg border bg-card px-4 py-2 text-left font-semibold text-navy data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">{value === "lunch" ? "Lunchtime learning" : value === "studio" ? "Physical Examination Studio" : value === "lab" ? "Request laboratory tests" : value}</TabsTrigger>)}
        </TabsList>
        {goals.map((value) => <TabsContent key={value} value={value}>
      {value === "Treat hypertension in CKD" ? <CkdLearnPanel /> : <div className="grid gap-4 md:grid-cols-2">
        {learnResources.filter((r) => r.goal === value).map((r) => { const I = icons[r.format]; return (
          <Panel key={r.id} color="gold">
            <div className="flex items-start gap-3"><Pictogram icon={I} tone="gold" /><div className="flex-1"><div className="flex flex-wrap gap-1.5"><Chip tone="warn">{r.format}</Chip><Chip><Clock className="size-3" /> {r.minutes}</Chip></div><h2 className="mt-2 text-lg font-bold">{r.title}</h2><p className="text-xs text-muted-foreground">Linked to: {r.linkedCaseLabel ?? "Hypertension Medication Review"}</p></div></div>
            {open?.id === r.id ? (
              <ul className="mt-3 space-y-1.5 fade-up">{r.points.map((p) => <li key={p} className="rounded-lg border-l-4 border-primary bg-primary-soft/50 p-2 text-sm">{p}</li>)}{r.sources?.length ? <li className="pt-1"><p className="text-xs font-semibold text-navy">Sources</p><ul className="mt-1 space-y-1">{r.sources.map((s) => <li key={s.url}><a className="text-sm font-semibold text-primary underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul></li> : null}</ul>
            ) : null}
            <div className="mt-4 flex gap-2"><Button size="sm" onClick={() => setOpen(open?.id === r.id ? null : r)}>{open?.id === r.id ? "Close" : "Start"}</Button><Button asChild size="sm" variant="ghost">{r.linkedCase === "albuminuric-ckd" ? <Link to="/practicelab/hypertension/$caseId" params={{ caseId: "albuminuric-ckd" }}>Practise the CKD case</Link> : <Link to="/practicelab/hypertension">Practise in case</Link>}</Button></div>
          </Panel>
        ); })}
      </div>}
        </TabsContent>)}
        <TabsContent value="studio">
          <h2 className="text-2xl font-bold">Physical Examination Studio</h2>
          <TechniqueLessons/>
          <div className="max-w-3xl"><KorotkoffTrainer/></div>
        </TabsContent>
        <TabsContent value="lab"><LabRequestStudio/></TabsContent>
        <TabsContent value="lunch"><LunchtimeQuiz/></TabsContent>
      </Tabs>
      <section className="my-6 border-y py-5"><h2 className="text-xl font-bold">Family origin, diabetes and individual choice</h2><p className="mt-3 text-sm">Ask self-reported family origin respectfully. Asian heritage is not a separate step-1 drug category. Cardiovascular/metabolic risk assessment uses validated tools and the person’s actual findings, not appearance.</p><div className="mt-3 flex flex-wrap gap-3"><Button asChild><Link to="/academy">Compare clinical contexts</Link></Button><a className="text-sm font-semibold text-primary underline" href={clinicalSources.nice.url}>NICE NG136 · 1.4.30–1.4.35</a><a className="text-sm font-semibold text-primary underline" href={clinicalSources.risk.url}>NICE NG238 · cardiovascular risk assessment</a></div></section><p className="mt-6 text-sm text-muted-foreground">Formats: Clinical Pearl 5–8 min · Clinical Refresher 12–15 min · Applied CPD 25–30 min.</p>
    </div>
  );
}
