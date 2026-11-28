import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MessagesSquare } from "lucide-react";
import { hypertensionCases, pathwayHint } from "@/lib/data";
import { useApp } from "@/lib/store";
import { PageHeader, Panel, fmtDate } from "@/components/kit";
import { AdvisorLadder } from "@/components/AdvisorLadder";
import { AdvisorDashboard, ThreadStatus } from "@/components/RoleDashboards";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/advisor")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Advisor Ladder – Flexylen PracticeLab" },
    { name: "description", content: "AI Coach, AI Consultant and Human Advisor support for your learning." },
    { property: "og:title", content: "Advisor Ladder – Flexylen PracticeLab" },
    { property: "og:description", content: "Escalating support: guiding questions, evidence-grounded explanations, then a senior colleague." },
  ] }),
  component: Advisor,
});

function Advisor() {
  const { state } = useApp();
  const [d, setD] = useState("");
  const steps = hypertensionCases.flatMap(c => c.decisions.map(decision => ({ c, decision })));
  const selected = steps.find(x => x.decision.id === d) ?? steps.find(x => x.c.id === state.activeCaseId) ?? steps[0];
  if (state.role !== "learner") return <AdvisorDashboard />;
  const mine = state.threads.filter((t) => t.learner === "You");
  return (
    <div>
      <PageHeader eyebrow="Advisor" title="The Advisor Ladder" intro="Start with a coach who asks the right questions. Climb only as far as you need." />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel>
          <label className="mb-4 block text-sm font-semibold text-navy">Case step
            <select value={selected.decision.id} onChange={(e) => setD(e.target.value)} className="mt-1 block w-full rounded-lg border bg-card p-2 text-sm">
              {steps.map(({ c, decision }) => <option key={decision.id} value={decision.id}>{c.complexity}: {c.title} – {decision.prompt}</option>)}
            </select>
          </label>
          <AdvisorLadder key={selected.decision.id} decisionId={selected.decision.id} stepTitle={selected.decision.prompt} customLadder={pathwayHint(selected.c, selected.decision)} caseTitle={selected.c.title} drugs={selected.c.drugs} />
        </Panel>
        <Panel title="My advisor queries" icon={MessagesSquare}>
          {mine.length === 0 ? <p className="text-sm text-muted-foreground">No queries yet. Level 3 sends your reasoning to a senior colleague.</p> : (
            <ul className="space-y-2">{mine.map((t) => (
              <li key={t.id} className={cn("rounded-xl border p-3 text-sm")}><div className="flex justify-between gap-2"><span className="font-semibold text-navy">{t.decision}</span><ThreadStatus t={t} /></div><p className="text-xs text-muted-foreground">{fmtDate(t.submitted)} · {t.advisorTitle}</p>{t.reply && <p className="mt-1">{t.reply}</p>}</li>
            ))}</ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Educators can answer queries by switching “View as” to Advisor in Profile → Educator &amp; demo settings.</p>
        </Panel>
      </div>
    </div>
  );
}
