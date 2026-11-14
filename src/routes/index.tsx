import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Flame, FlaskConical, Target, HardDriveDownload, MessagesSquare, FileCheck2, Award } from "lucide-react";
import { competencies, hypertensionCase, missions, modulePacks } from "@/lib/data";
import { useApp, bestAttempt } from "@/lib/store";
import { competencyScores } from "@/lib/passport";
import { Bar, Chip, Panel, fmtDate } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { RecallCard } from "@/components/RecallCard";
import { AdvisorDashboard, SupervisorDashboard } from "@/components/RoleDashboards";
import consult from "@/assets/consultation.jpg";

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
  const decided = Object.keys(state.decisions).length;
  const progress = state.caseCompletedAt ? 100 : Math.round(((state.revealed.length > 0 ? 1 : 0) + decided) / 4 * 100);
  const mission = missions[0];
  const ms = state.missions[mission.id];
  const best = bestAttempt(state.attempts);
  const hour = new Date().getHours();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 fade-up">
        <div><p className="text-sm text-muted-foreground">Good {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"},</p><h1 className="text-4xl font-extrabold sm:text-5xl">Amara</h1></div>
        <Chip tone="primary"><Flame className="size-3.5" /> 6-day learning streak</Chip>
      </div>

      <div className="image-hero fade-up shadow-xl">
        <img src={consult} alt="Pharmacist consultation (illustrative)" width={1280} height={768} className="absolute inset-0 h-full w-full object-cover" />
        <div className="hero-overlay absolute inset-0" />
        <div className="relative max-w-xl p-6 text-navy-foreground sm:p-10 [&_h2]:text-navy-foreground">
          <p className="section-bar">{state.caseCompletedAt ? "Case completed" : state.revealed.length ? "Continue current case" : "Recommended PracticeLab case"}</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">{hypertensionCase.title}</h2>
          <p className="mt-1 text-navy-muted">David, 62 · fictional · {hypertensionCase.minutes} min · works offline</p>
          <div className="mt-4 max-w-sm"><Bar value={progress} label="Case progress" /><p className="mt-1 text-xs text-navy-muted">{progress}% complete</p></div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="lg"><Link to="/practicelab/hypertension">{state.caseCompletedAt ? "Review case" : state.revealed.length ? "Continue" : "Start case"} <ArrowRight /></Link></Button>
            {state.caseCompletedAt && <Button asChild variant="onNavy" size="lg"><Link to="/assessment">{best ? `Assessment: ${Math.round(best.pct * 100)}%` : "Take assessment"}</Link></Button>}
          </div>
          <p className="mt-5 text-xs text-navy-muted">Educational support, not a substitute for clinical judgement. Fictional case.</p>
        </div>
      </div>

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
            <li className="flex justify-between"><span>AI Coach & Consultant</span>{online ? <Chip tone="ok">Available</Chip> : <Chip tone="warn">Offline hints</Chip>}</li>
            <li className="flex justify-between"><span>Senior Clinical Pharmacist</span>{online ? <Chip tone="ok">~1 working day</Chip> : <Chip>Online only</Chip>}</li>
          </ul>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/advisor">Open Advisor</Link></Button>
        </Panel>
        <Panel title="CPD this year" icon={FileCheck2}>
          <div className="flex items-end gap-2"><span className="font-display text-3xl font-extrabold text-navy">{(14.5 + (state.caseCompletedAt ? 0.75 : 0)).toFixed(1)}</span><span className="pb-1 text-sm text-muted-foreground">hours logged</span></div>
          <p className="text-sm text-muted-foreground">{state.reflection.learned ? "1 reflection recorded this month" : "Reflection pending for current case"}</p>
          <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/cpd">Open CPD record</Link></Button>
        </Panel>
      </div>
      <div className="flex"><Button asChild variant="ghost"><Link to="/practicelab"><FlaskConical /> Browse PracticeLab</Link></Button></div>
    </div>
  );
}
