import { useEffect, useState, type ReactNode } from "react";
import { AiImageLabel } from "@/components/AiImageLabel";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Compass, ClipboardCheck, Pill, Activity, ShieldAlert, BookOpen, PenLine, LockKeyhole, Circle, CircleDashed, CircleCheck, Clock } from "lucide-react";
import { useApp } from "@/lib/store";
import { hypertensionCases, type PathwayCase } from "@/lib/data";
import { developmentDomains, challengeStages } from "@/lib/prescribing";
import { coreCasesFor, comparisonCasesFor, topicCases, caseCountLabel, safelyCompletedIds, unlockHint, caseStatus, caseStatusLabel, caseFilters, filterCounts, matchesFilter, nextCaseId, type CaseFilter, type CaseStatus } from "@/lib/case-list";
import { getTopic, isDraftTopic, partVisible, type TopicId } from "@/lib/topics";
import { dosePractice } from "@/lib/lipid-drugs";
import { visibleNavigator } from "@/lib/navigators";
import { DraftBadge, CasesBreadcrumb, CaseLink, HelpMeDecideLink } from "./Topics";
import { DosePractice } from "./lipids/DosePractice";
import { cn } from "@/lib/utils";
import { GlossCard } from "./GlossCard";
import { Button } from "./ui/button";
import { Chip, Pictogram, Bar } from "./kit";
import { OfflineDownload } from "./OfflineDownload";
import { patientImages } from "@/lib/offline";
import consultation from "@/assets/consultation.jpg";
export function DevelopmentMap(){const {state}=useApp();const attempts=state.prescribingAttempts;return <section className="mt-7"><h2 className="mb-4 text-2xl font-bold">Prescriber Development Map</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{developmentDomains.map((name,i)=>{const rubric=name==='Formulary & Supply'||name==='Administration & Frailty'?name:name==='Monitoring'?'Monitoring':name==='Documentation'?'Documentation':name==='Referral'?'Escalation':name==='Safety'?'Safety checks':name==='Selecting / titrating therapy'?'Prescribing choice':name==='Shared decisions'?'Counselling':'Assessment';const evidenced=attempts.filter(a=>a.result.passed&&a.result.scores[rubric]===100&&(name!=="Administration & Frailty"||a.caseId==="carehome-dysphagia")&&(name!=="Formulary & Supply"||a.caseId==="supply-shortage"));const c=hypertensionCases.find(c=>c.id===(name==="Administration & Frailty"?"carehome-dysphagia":name==="Formulary & Supply"?"supply-shortage":name==="Referral"?"pregnancy-26":name==="Resistant / secondary HTN"?"resistant-ckd":name==="Comorbidities"?"albuminuric-ckd":"first-prescription"))??hypertensionCases[0];return <div className="border-b py-3" key={name}><h3 className="font-bold">{name}</h3><p className="mt-1 text-xs text-muted-foreground">{name==='Evidence appraisal'?Object.keys(state.journalAppraisals).length:evidenced.length} saved learning records · educator sign-off pending</p><div className="mt-2"><Bar value={name==='Evidence appraisal'?Math.min(100,Object.keys(state.journalAppraisals).length*33):Math.min(100,evidenced.length*20)} label={name}/></div><Button asChild variant="link" size="sm" className="px-0">{name==='Evidence appraisal'?<Link to="/academy/journal-club">Journal Club<ArrowRight/></Link>:<Link to="/practicelab/hypertension/$caseId" params={{caseId:c.id}}>Linked practice<ArrowRight/></Link>}</Button></div>;})}</div><p className="mt-4 text-xs text-muted-foreground">Training evidence is not independent-prescribing certification. Real supervisor sign-off is separate and not connected.</p></section>;}
export function Academy({ topic: topicId = "hypertension" }: { topic?: TopicId } = {}) {
  const topic = getTopic(topicId);
  const htn = topicId === "hypertension";
  const allCases = topicCases[topicId], coreCases = coreCasesFor(topicId), comparisonCases = comparisonCasesFor(topicId);
  const { state } = useApp();
  const [hydrated, setHydrated] = useState(false);
  const [filter, setFilter] = useState<CaseFilter>("all");
  useEffect(() => setHydrated(true), []);
  const educator = state.role !== "learner";
  const completed = safelyCompletedIds(state);
  if (!hydrated) return <p className="py-8 text-muted-foreground">Loading cases…</p>;
  const coreDone = coreCases.filter((c) => completed.has(c.id)).length;
  const statuses = Object.fromEntries(allCases.map((c) => [c.id, caseStatus(c.id, state, completed, educator)])) as Record<string, CaseStatus>;
  const counts = filterCounts(Object.values(statuses));
  const upNext = nextCaseId(statuses, topicId);
  const shownCore = coreCases.filter((c) => matchesFilter(statuses[c.id]!, filter));
  const shownComparisons = comparisonCases.filter((c) => matchesFilter(statuses[c.id]!, filter));
  const filterName = caseFilters.find((f) => f.id === filter)!.label;
  // Lipids dose practice: inside the (gated) Lipids page, and additionally held back by its own release switch.
  const showDosePractice = topicId === "lipids" && partVisible(dosePractice, state.role);
  // "Help me decide": shown whenever this topic has a navigator the viewer may see (src/lib/navigators.ts).
  const nav = visibleNavigator(topicId, state.role);
  const helpButton = nav && <Button asChild variant="outline" className="min-h-11 sm:min-h-9"><HelpMeDecideLink topic={topicId}>Help me decide<Compass /></HelpMeDecideLink></Button>;
  return (
    <div>
      <CasesBreadcrumb topic={topicId} />
      <header className="relative mb-4 overflow-hidden rounded-lg bg-navy">
        <img src={consultation} width={1536} height={1024} className="absolute inset-0 h-full w-full object-cover" alt="AI-generated image of a fictional primary-care consultation" />
        <div className="absolute inset-0 bg-navy/80" />
        <AiImageLabel className="left-auto right-2" />
        <div className="relative max-w-3xl p-5 text-navy-foreground sm:px-8 sm:py-6">
          <p className="text-sm font-bold">PracticeLab · UK primary care</p>
          <h1 className="mt-2 text-2xl font-extrabold text-navy-foreground sm:text-3xl">{topic.name} Prescribing Academy</h1>
          {isDraftTopic(topicId) && <DraftBadge className="mt-2" />}
          <p className="mt-2 text-base">Assess the person. Make a safe plan. Monitor the outcome.</p>
          <p className="mt-1 text-sm text-navy-muted">{caseCountLabel(topicId)}</p>
          {htn ? <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild className="min-h-11 sm:min-h-9"><Link to="/academy/challenge">Applied Prescribing Challenge<ArrowRight /></Link></Button>
            <Button asChild variant="outline" className="min-h-11 sm:min-h-9"><Link to="/academy/evidence">Curated evidence<BookOpen /></Link></Button>
            {helpButton}
          </div> : <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild className="min-h-11 sm:min-h-9"><Link to="/gems/$gemId" params={{ gemId: "lipids-on-one-screen" }}>Quick Gem: Lipids on one screen<ArrowRight /></Link></Button>
            {helpButton}
            {showDosePractice && <Button asChild variant="outline" className="min-h-11 sm:min-h-9"><a href="#dose-practice">Dose practice<Pill /></a></Button>}
            <Button asChild variant="outline" className="min-h-11 sm:min-h-9"><Link to="/library">Go deeper links<BookOpen /></Link></Button>
          </div>}
        </div>
      </header>
      {htn && <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[{ name: "Assess", icon: ClipboardCheck }, { name: "Prescribe", icon: Pill }, { name: "Monitor", icon: Activity }, { name: "Escalate", icon: ShieldAlert }, { name: "Evidence", icon: BookOpen }, { name: "Reflect", icon: PenLine }].map((x, i) => (
          <Button key={x.name} asChild variant="outline" className="h-auto min-h-11 justify-start gap-2 rounded-lg px-3 py-2">
            <Link to={i === 4 ? "/academy/evidence" : i === 5 ? "/passport" : "/academy/challenge"}>
              <Pictogram icon={x.icon} className="size-8 [&_svg]:size-4" tone={i === 3 ? "alert" : i === 4 ? "gold" : i === 5 ? "purple" : i === 1 || i === 2 ? "emerald" : "primary"} />
              {x.name}
            </Link>
          </Button>
        ))}
      </div>}
      <section aria-labelledby="core-pathway">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="core-pathway" className="text-2xl font-bold">Core pathway · {coreCases.length} cases</h2>
            <p className="mt-1 text-sm text-muted-foreground">{coreDone} / {coreCases.length} completed safely. Cases 1–{topic.openAtStart} are open to start with; each later case opens once all earlier ones are completed safely.</p>
          </div>
          {htn && <OfflineDownload id="pack-htn" />}
        </div>
        <div role="group" aria-label="Show cases" className="mb-4 flex flex-wrap gap-2">
          {caseFilters.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-9",
                filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>
              {f.label}<span className={cn("rounded-full px-1.5 text-xs tabular-nums", filter === f.id ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground")}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">{filterName}: {shownCore.length + shownComparisons.length} of {allCases.length} cases shown</p>
        {educator && <p className="mb-4 text-xs text-muted-foreground">Educator view: all cases are open. Change this in Profile → Educator &amp; demo settings.</p>}
        <CaseList cases={shownCore} empty={`No core pathway cases under “${filterName}”.`} render={(c) => { const i = coreCases.indexOf(c); return <CaseRow c={c} label={`Case ${i + 1}`} tag={htn && i >= 8 ? coreTag(c.id) : undefined} status={statuses[c.id]!} upNext={c.id === upNext} completed={completed} topic={topicId} />; }} />
      </section>
      {comparisonCases.length > 0 && <section aria-labelledby="optional-comparisons" className="mt-8 border-t pt-6">
        <h2 id="optional-comparisons" className="text-2xl font-bold">Optional comparisons · same BP, different clinical contexts</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Optional and open any time: {comparisonCases.length} patients share the same blood pressure (clinic 164/100, daytime ABPM 156/96), so you can compare how family origin, diabetes and other conditions change the plan.</p>
        <div className="mt-4">
          <CaseList cases={shownComparisons} empty={`No comparison cases under “${filterName}”.`} render={(c) => <CaseRow c={c} label={`Comparison ${comparisonCases.indexOf(c) + 1}`} status={statuses[c.id]!} upNext={false} completed={completed} topic={topicId} />} />
        </div>
      </section>}
      {showDosePractice && <DosePractice />}
      {htn && <DevelopmentMap />}
      {htn && <section className="mt-7 border-y py-5">
        <h2 className="text-xl font-bold">Completed prescribing debrief — illustrative example</h2>
        <Chip tone="primary">Sample, not your achievement</Chip>
        <p className="mt-3 text-sm">Good at Home, High in Clinic: valid HBPM 128/80, stable tests, no adverse effects. No new prescription. Continued existing treatment with documented target, shared decision and planned review; avoid unnecessary escalation.</p>
        <p className="mt-2 text-xs text-muted-foreground">Example evidence: NICE NG136 · assessment, choice, safety, monitoring, counselling and documentation 100%; dose/formulation not applicable; educator sign-off pending.</p>
      </section>}
      <p className="mt-5 text-xs text-muted-foreground">All patients are fictional. Portraits and scene photos are AI-generated.</p>
    </div>
  );
}
function coreTag(id: string) {
  const alert = id.includes("pregnancy") || ["carehome-dysphagia", "resistant-ckd", "ace-renal", "severe-bp"].includes(id);
  const text = id.includes("pregnancy") ? "Pregnancy pathway" : id === "carehome-dysphagia" ? "Administration risk" : id === "supply-shortage" ? "Supply continuity" : "Individualised risk";
  return { alert, text };
}
function CaseList({ cases, empty, render }: { cases: PathwayCase[]; empty: string; render: (c: PathwayCase) => ReactNode }) {
  if (cases.length === 0) return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{empty}</p>;
  return <ul className="grid gap-3 lg:grid-cols-2">{cases.map((c) => <li key={c.id} className="flex">{render(c)}</li>)}</ul>;
}
const statusStyle: Record<CaseStatus, { icon: typeof Circle; className: string }> = {
  locked: { icon: LockKeyhole, className: "text-muted-foreground" },
  "not-started": { icon: Circle, className: "text-muted-foreground" },
  "in-progress": { icon: CircleDashed, className: "text-primary" },
  completed: { icon: CircleCheck, className: "text-success-strong" },
};
function CaseRow({ c, label, tag, status, upNext, completed, topic }: { c: PathwayCase; label: string; tag?: { alert: boolean; text: string } | undefined; status: CaseStatus; upNext: boolean; completed: Set<string>; topic: TopicId }) {
  const { icon: StatusIcon, className: statusClass } = statusStyle[status];
  const action = status === "completed" ? "Review" : status === "in-progress" ? "Continue" : "Open case";
  return (
    <GlossCard color="blue" achieved={status === "completed"} data-case-status={status} data-up-next={upNext || undefined}
      className={cn("flex w-full flex-wrap items-center gap-x-3 gap-y-2 p-3 sm:flex-nowrap", upNext && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
      <img src={patientImages[c.id]} alt={`AI-generated portrait of the fictional patient in ${c.title}`} width={52} height={52} loading="lazy" className="size-13 shrink-0 self-start rounded-full object-cover object-[center_35%] ring-2 ring-card" />
      <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-auto">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Chip tone="navy">{label} · {c.complexity}</Chip>
          {tag && <Chip tone={tag.alert ? "alert" : "primary"}>{tag.text}</Chip>}
          {upNext && <Chip tone="primary">Up next</Chip>}
          {isDraftTopic(topic) && <DraftBadge />}
        </div>
        <h3 className="mt-1 font-bold leading-snug">{c.title}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground sm:line-clamp-1" title={c.outcomes[0]}>{c.outcomes[0]}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className={cn("inline-flex items-center gap-1 font-semibold", statusClass)}><StatusIcon className="size-3.5" aria-hidden />{caseStatusLabel[status]}</span>
          <span>Fictional · {c.patient.age} years</span>
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{c.minutes} min</span>
        </p>
      </div>
      <div className="w-full shrink-0 sm:w-auto">
        {status === "locked" ? (
          <Button variant="outline" disabled className="h-auto min-h-11 w-full max-w-full whitespace-normal text-left text-xs sm:min-h-9 sm:w-40"><LockKeyhole />{unlockHint(c.id, completed)}</Button>
        ) : (
          <Button asChild variant={status === "completed" ? "outline" : "default"} className="min-h-11 w-full sm:min-h-9 sm:w-auto"><CaseLink topic={topic} caseId={c.id}>{action}<ArrowRight /></CaseLink></Button>
        )}
      </div>
    </GlossCard>
  );
}
export function Challenge(){const {state}=useApp();const stage=state.prescribingAttempts.some(a=>a.caseId==='first-prescription')?6:state.cases['first-prescription']?.completedAt?3:state.cases['first-prescription']?.revealed.length?1:0;return <div><p className="section-bar">Applied prescribing</p><h1 className="mt-3 text-3xl font-bold">30-minute Prescribing Challenge</h1><p className="mt-3 text-muted-foreground">First Prescription, Shared Decision · estimates only, no forced timer</p><ol className="my-6 grid gap-3 sm:grid-cols-2">{challengeStages.map((x,i)=><li key={x.title} className="flex items-center gap-3 border-b py-3"><Chip tone={i===stage?'primary':'default'}>{i+1}</Chip><div><strong>{x.title}</strong><p className="text-sm text-muted-foreground">{x.minutes} min estimated</p></div></li>)}</ol><Button asChild><Link to="/practicelab/hypertension/$caseId" params={{caseId:'first-prescription'}}>Enter the encounter<ArrowRight/></Link></Button><Button asChild className="ml-3" variant="outline"><Link to="/academy/evidence">Evidence</Link></Button><p className="mt-5 text-xs text-muted-foreground">Training simulation, not a prescription or independent-prescribing qualification.</p></div>;}