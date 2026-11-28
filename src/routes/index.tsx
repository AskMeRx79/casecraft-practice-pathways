import { createFileRoute, Link } from "@tanstack/react-router";
import { AiImageLabel } from "@/components/AiImageLabel";
import { ArrowRight, Flame, Target, HardDriveDownload, MessagesSquare, FileCheck2, Award } from "lucide-react";
import { competencies, hypertensionCases, missions, modulePacks } from "@/lib/data";
import { useApp, bestAttempt, emptyCaseProgress } from "@/lib/store";
import { competencyScores } from "@/lib/passport";
import { Bar, Chip, Panel, fmtDate } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { RecallCard } from "@/components/RecallCard";
import { AdvisorDashboard, SupervisorDashboard } from "@/components/RoleDashboards";
import consult from "@/assets/consultation.jpg";
import { BrandLogo } from "@/components/BrandLogo";
import { Input } from "@/components/ui/input";
import { caseCountLabel } from "@/lib/case-list";
import { completedCaseCount, completedCaseMinutes, learningStreak, reflectionCount } from "@/lib/learner-stats";
import { useState } from "react";
import { WelcomeIntro } from "@/components/HowItWorks";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Flexylen PracticeLab – Learn by doing in primary care" },
    { name: "description", content: "A digital apprenticeship for UK primary care pharmacists: realistic cases, advisors, skills passport and CPD." },
    { property: "og:title", content: "Flexylen PracticeLab" },
    { property: "og:description", content: "Learn by doing: realistic cases, decisions, consequences and reflection." },
  ] }),
  component: Home,
});

function Home() {
  const { state } = useApp();
  if (state.role === "advisor") return <AdvisorDashboard />;
  if (state.role === "supervisor") return <SupervisorDashboard />;
  return <LearnerHome />;
}

function LearnerHome() {
  const { state, online } = useApp();
  const scores = competencyScores(state);
  const current = hypertensionCases.find(c=>c.id===state.activeCaseId) ?? hypertensionCases.find(c=>!state.cases[c.id]?.completedAt) ?? hypertensionCases[0];
  const cp = state.cases[current.id] ?? emptyCaseProgress();
  const progress = Math.round(Object.keys(cp.decisions).length/current.decisions.length*100);
  const mission = missions.find(m=>m.caseId===current.id) ?? missions[0];
  const ms = state.missions[mission.id];
  const best = bestAttempt(state.attempts);
  const hour = new Date().getHours();
  const name = state.settings.learnerName.trim();
  const streak = learningStreak(state);
  const casesDone = completedCaseCount(state);
  const reflections = reflectionCount(state);
  const minutes = completedCaseMinutes(state);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 fade-up">
        <div className="flex items-center gap-3"><BrandLogo compact /><div>{name ? <><p className="text-sm text-muted-foreground">Good {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"},</p><h1 className="text-4xl font-extrabold sm:text-5xl">{name}</h1></> : <><h1 className="text-4xl font-extrabold sm:text-5xl">Welcome</h1><NamePrompt /></>}</div></div>
        {streak >= 2 && <Chip tone="primary"><Flame className="size-3.5" /> {streak}-day learning streak</Chip>}
      </div>

      <WelcomeIntro />

      <div className="image-hero fade-up shadow-xl">
        <img src={consult} alt="AI-generated image of a fictional pharmacist consultation" width={1280} height={768} className="absolute inset-0 h-full w-full object-cover" />
        <div className="hero-overlay absolute inset-0" />
        <AiImageLabel className="left-auto right-3 bottom-3" />
        <div className="relative max-w-xl p-6 text-navy-foreground sm:p-10 [&_h2]:text-navy-foreground">
          <p className="section-bar">{cp.completedAt ? "Case completed" : cp.revealed.length ? "Continue current case" : "Recommended PracticeLab case"}</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">{current.title}</h2>
          <p className="mt-1 text-navy-muted">{current.complexity} · fictional · {current.minutes} min</p>
          <div className="mt-4 max-w-sm"><Bar value={progress} label="Case progress" /><p className="mt-1 text-xs text-navy-muted">{progress}% complete</p></div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="lg"><Link to="/practicelab/hypertension/$caseId" params={{caseId:current.id}}>{cp.completedAt ? "Review case" : cp.revealed.length ? "Continue" : "Start case"} <ArrowRight /></Link></Button>
            {cp.completedAt && <Button asChild variant="onNavy" size="lg"><Link to="/assessment">{best ? `Assessment: ${Math.round(best.pct * 100)}%` : "Take assessment"}</Link></Button>}
          </div>
          <p className="mt-5 text-xs text-navy-muted">All patients are fictional. Portraits and scene photos are AI-generated.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-y py-4"><div><h2 className="text-xl font-bold">Hypertension Prescribing Academy</h2><p className="text-sm text-muted-foreground">{caseCountLabel()} · Assess · Prescribe · Monitor · Escalate · Evidence · Reflect</p></div><Button asChild><Link to="/practicelab/hypertension">All cases<ArrowRight/></Link></Button></div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Panel title="Skills Passport" icon={Award} action={<Link to="/passport" className="text-xs font-semibold text-primary">View</Link>}>
          <ul className="space-y-2.5">{competencies.map((c) => <li key={c.id}><div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-navy">{c.name}</span><span className="text-muted-foreground">{scores[c.id].score}%</span></div><Bar value={scores[c.id].score} label={c.name} /></li>)}</ul>
        </Panel>
        <Panel title="Workplace mission" icon={Target} action={<Chip tone={ms?.status === "applied" ? "ok" : "warn"}>{ms?.status === "applied" ? "Evidenced" : "Pending"}</Chip>}>
          <p className="text-sm text-navy">{mission.task}</p>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/missions">Update mission</Link></Button>
        </Panel>
        <RecallCard />
        <Panel title="Offline modules" icon={HardDriveDownload} action={<Link to="/library" className="text-xs font-semibold text-primary">Manage</Link>}>
          <ul className="space-y-2 text-sm">{modulePacks.map((p) => <li key={p.id} className="flex items-center justify-between gap-2"><span className="text-navy">{p.title}</span>{state.downloads[p.id] ? <Chip tone="ok">Downloaded</Chip> : <Chip>—</Chip>}</li>)}</ul>
          <p className="mt-2 text-xs text-muted-foreground">Last downloaded {fmtDate(state.downloads["pack-htn"])}</p>
        </Panel>
        <Panel title="Advisor availability" icon={MessagesSquare}>
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><span>Coach & Consultant</span><Chip tone="primary">Pre-authored hints</Chip></li>
            <li className="flex justify-between"><span>Human advisor queue</span>{online ? <Chip tone="primary">Local demo</Chip> : <Chip>Online only</Chip>}</li>
          </ul>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/advisor">Open Advisor</Link></Button>
        </Panel>
        <Panel title="CPD record" icon={FileCheck2}>
          <p className="font-display text-lg font-extrabold text-navy">{casesDone} {casesDone === 1 ? "case" : "cases"} completed · {reflections} {reflections === 1 ? "reflection" : "reflections"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{minutes ? `About ${minutes} minutes of estimated case time on this device.` : "Complete a case to start your record."}</p>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/cpd">Open CPD record</Link></Button>
        </Panel>
      </div>
    </div>
  );
}

function NamePrompt() {
  const { update } = useApp();
  const [value, setValue] = useState("");
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const learnerName = value.trim();
    if (learnerName) update((s) => ({ ...s, settings: { ...s.settings, learnerName } }));
  };
  return (
    <form onSubmit={save} className="mt-2 flex flex-wrap items-center gap-2">
      <label htmlFor="learner-name" className="text-sm text-muted-foreground">What should we call you?</label>
      <Input id="learner-name" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Your first name" className="h-8 w-40" autoComplete="given-name" maxLength={40} />
      <Button type="submit" size="sm" variant="outline" disabled={!value.trim()}>Save</Button>
    </form>
  );
}
