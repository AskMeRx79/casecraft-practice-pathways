import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardCheck, Pill, Activity, ShieldAlert, BookOpen, PenLine, LockKeyhole } from "lucide-react";
import { useApp } from "@/lib/store";
import { hypertensionCases, type PathwayCase } from "@/lib/data";
import { developmentDomains, challengeStages } from "@/lib/prescribing";
import { coreCases, comparisonCases, caseCountLabel, safelyCompletedIds, caseUnlocked, unlockHint } from "@/lib/case-list";
import { GlossCard } from "./GlossCard";
import { Button } from "./ui/button";
import { Chip, Pictogram, Bar } from "./kit";
import { OfflineDownload } from "./OfflineDownload";
import { patientImages } from "@/lib/offline";
import consultation from "@/assets/consultation.jpg";
export function DevelopmentMap(){const {state}=useApp();const attempts=state.prescribingAttempts;return <section className="mt-7"><h2 className="mb-4 text-2xl font-bold">Prescriber Development Map</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{developmentDomains.map((name,i)=>{const rubric=name==='Formulary & Supply'||name==='Administration & Frailty'?name:name==='Monitoring'?'Monitoring':name==='Documentation'?'Documentation':name==='Referral'?'Escalation':name==='Safety'?'Safety checks':name==='Selecting / titrating therapy'?'Prescribing choice':name==='Shared decisions'?'Counselling':'Assessment';const evidenced=attempts.filter(a=>a.result.passed&&a.result.scores[rubric]===100&&(name!=="Administration & Frailty"||a.caseId==="carehome-dysphagia")&&(name!=="Formulary & Supply"||a.caseId==="supply-shortage"));const c=hypertensionCases.find(c=>c.id===(name==="Administration & Frailty"?"carehome-dysphagia":name==="Formulary & Supply"?"supply-shortage":name==="Referral"?"pregnancy-26":name==="Resistant / secondary HTN"?"resistant-ckd":name==="Comorbidities"?"albuminuric-ckd":"first-prescription"))??hypertensionCases[0];return <div className="border-b py-3" key={name}><h3 className="font-bold">{name}</h3><p className="mt-1 text-xs text-muted-foreground">{name==='Evidence appraisal'?Object.keys(state.journalAppraisals).length:evidenced.length} saved learning records · educator sign-off pending</p><div className="mt-2"><Bar value={name==='Evidence appraisal'?Math.min(100,Object.keys(state.journalAppraisals).length*33):Math.min(100,evidenced.length*20)} label={name}/></div><Button asChild variant="link" size="sm" className="px-0">{name==='Evidence appraisal'?<Link to="/academy/journal-club">Journal Club<ArrowRight/></Link>:<Link to="/practicelab/hypertension/$caseId" params={{caseId:c.id}}>Linked practice<ArrowRight/></Link>}</Button></div>;})}</div><p className="mt-4 text-xs text-muted-foreground">Training evidence is not independent-prescribing certification. Real supervisor sign-off is separate and not connected.</p></section>;}
export function Academy() {
  const { state } = useApp();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const educator = state.role !== "learner";
  const completed = safelyCompletedIds(state);
  if (!hydrated) return <p className="py-8 text-muted-foreground">Loading cases…</p>;
  const coreDone = coreCases.filter((c) => completed.has(c.id)).length;
  return (
    <div>
      <header className="relative mb-6 min-h-[330px] overflow-hidden rounded-lg bg-navy">
        <img src={consultation} width={1536} height={1024} className="absolute inset-0 h-full w-full object-cover" alt="Fictional primary-care consultation" />
        <div className="absolute inset-0 bg-navy/80" />
        <div className="relative max-w-3xl p-6 text-navy-foreground sm:p-9">
          <p className="text-sm font-bold">PracticeLab · UK primary care</p>
          <h1 className="mt-3 text-3xl font-extrabold text-navy-foreground sm:text-4xl">Hypertension Prescribing Academy</h1>
          <p className="mt-4 text-base">Assess the person. Make a safe plan. Monitor the outcome.</p>
          <p className="mt-2 text-sm text-navy-muted">{caseCountLabel()}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild><Link to="/academy/challenge">Applied Prescribing Challenge<ArrowRight /></Link></Button>
            <Button asChild variant="outline"><Link to="/academy/evidence">Curated evidence<BookOpen /></Link></Button>
          </div>
        </div>
      </header>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-6">
        {[{ name: "Assess", icon: ClipboardCheck }, { name: "Prescribe", icon: Pill }, { name: "Monitor", icon: Activity }, { name: "Escalate", icon: ShieldAlert }, { name: "Evidence", icon: BookOpen }, { name: "Reflect", icon: PenLine }].map((x, i) => (
          <Button key={x.name} asChild variant="outline" className="h-auto flex-col gap-2 rounded-lg p-4">
            <Link to={i === 4 ? "/academy/evidence" : i === 5 ? "/passport" : "/academy/challenge"}>
              <Pictogram icon={x.icon} tone={i === 3 ? "alert" : i === 4 ? "gold" : i === 5 ? "purple" : i === 1 || i === 2 ? "emerald" : "primary"} />
              {x.name}
            </Link>
          </Button>
        ))}
      </div>
      <section aria-labelledby="core-pathway">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="core-pathway" className="text-2xl font-bold">Core pathway · {coreCases.length} cases</h2>
            <p className="mt-1 text-sm text-muted-foreground">{coreDone} / {coreCases.length} completed safely. Cases 1–4 are open to start with; each later case opens once all earlier ones are completed safely.</p>
          </div>
          <OfflineDownload id="pack-htn" />
        </div>
        {educator && <p className="mb-4 text-xs text-muted-foreground">Educator view: all cases are open. Change this in Profile → Educator &amp; demo settings.</p>}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {coreCases.map((c, i) => <CaseCard key={c.id} c={c} label={String(i + 1).padStart(2, "0")} tag={i >= 8 ? coreTag(c.id) : undefined} completed={completed} educator={educator} />)}
        </div>
      </section>
      <section aria-labelledby="optional-comparisons" className="mt-8 border-t pt-6">
        <h2 id="optional-comparisons" className="text-2xl font-bold">Optional comparisons · same BP, different clinical contexts</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Optional and open any time: {comparisonCases.length} patients share the same blood pressure (clinic 164/100, daytime ABPM 156/96), so you can compare how family origin, diabetes and other conditions change the plan.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {comparisonCases.map((c, i) => <CaseCard key={c.id} c={c} label={`Comparison ${i + 1}`} completed={completed} educator={educator} />)}
        </div>
      </section>
      <DevelopmentMap />
      <section className="mt-7 border-y py-5">
        <h2 className="text-xl font-bold">Completed prescribing debrief — illustrative example</h2>
        <Chip tone="primary">Sample, not your achievement</Chip>
        <p className="mt-3 text-sm">Good at Home, High in Clinic: valid HBPM 128/80, stable tests, no adverse effects. No new prescription. Continued existing treatment with documented target, shared decision and planned review; avoid unnecessary escalation.</p>
        <p className="mt-2 text-xs text-muted-foreground">Example evidence: NICE NG136 · assessment, choice, safety, monitoring, counselling and documentation 100%; dose/formulation not applicable; educator sign-off pending.</p>
      </section>
      <p className="mt-5 text-xs text-muted-foreground">All patients and photos are fictional.</p>
    </div>
  );
}
function coreTag(id: string) {
  const alert = id.includes("pregnancy") || ["carehome-dysphagia", "resistant-ckd", "ace-renal", "severe-bp"].includes(id);
  const text = id.includes("pregnancy") ? "Pregnancy pathway" : id === "carehome-dysphagia" ? "Administration risk" : id === "supply-shortage" ? "Supply continuity" : "Individualised risk";
  return { alert, text };
}
function CaseCard({ c, label, tag, completed, educator }: { c: PathwayCase; label: string; tag?: { alert: boolean; text: string } | undefined; completed: Set<string>; educator: boolean }) {
  const unlocked = caseUnlocked(c.id, completed, educator);
  const safe = completed.has(c.id);
  return (
    <GlossCard color="blue" achieved={safe}>
      <img src={patientImages[c.id]} alt={`Fictional clinical teaching illustration for ${c.title}`} width={758} height={502} loading="lazy" className="mb-4 aspect-[2.5/1] w-full rounded-lg object-cover object-[center_35%]" />
      <div className="flex flex-wrap gap-2">
        <Chip tone="navy">{label} · {c.complexity}</Chip>
        {tag && <Chip tone={tag.alert ? "alert" : "primary"}>{tag.text}</Chip>}
        {safe && <Chip tone="ok">Completed</Chip>}
      </div>
      <h3 className="mt-3 text-lg font-bold">{c.title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">Fictional · {c.patient.age} years · {c.minutes} min</p>
      <p className="mt-2 text-sm">{c.outcomes[0]}</p>
      <div className="mt-4">
        {unlocked ? (
          <Button asChild variant={safe ? "outline" : "default"}><Link to="/practicelab/hypertension/$caseId" params={{ caseId: c.id }}>{safe ? "Review" : "Open case"}<ArrowRight /></Link></Button>
        ) : (
          <Button variant="outline" disabled className="h-auto whitespace-normal text-left"><LockKeyhole />{unlockHint(c.id, completed)}</Button>
        )}
      </div>
    </GlossCard>
  );
}
export function Challenge(){const {state}=useApp();const stage=state.prescribingAttempts.some(a=>a.caseId==='first-prescription')?6:state.cases['first-prescription']?.completedAt?3:state.cases['first-prescription']?.revealed.length?1:0;return <div><p className="section-bar">Applied prescribing</p><h1 className="mt-3 text-3xl font-bold">30-minute Prescribing Challenge</h1><p className="mt-3 text-muted-foreground">First Prescription, Shared Decision · estimates only, no forced timer</p><ol className="my-6 grid gap-3 sm:grid-cols-2">{challengeStages.map((x,i)=><li key={x.title} className="flex items-center gap-3 border-b py-3"><Chip tone={i===stage?'primary':'default'}>{i+1}</Chip><div><strong>{x.title}</strong><p className="text-sm text-muted-foreground">{x.minutes} min estimated</p></div></li>)}</ol><Button asChild><Link to="/practicelab/hypertension/$caseId" params={{caseId:'first-prescription'}}>Enter the encounter<ArrowRight/></Link></Button><Button asChild className="ml-3" variant="outline"><Link to="/academy/evidence">Evidence</Link></Button><p className="mt-5 text-xs text-muted-foreground">Training simulation, not a prescription or independent-prescribing qualification.</p></div>;}