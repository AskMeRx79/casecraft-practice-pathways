import { useState } from "react";
import { Inbox, AlertTriangle, CheckCircle2, ArrowUpRight, Users, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { cohort, competencies, type AdvisorThread } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, PageHeader, Panel, Stat, fmtDate } from "./kit";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { cn } from "@/lib/utils";

const statusTone = { pending: "warn", answered: "ok", escalated: "alert" } as const;

export function ThreadStatus({ t }: { t: AdvisorThread }) {
  return <Chip tone={statusTone[t.status]}>{t.status[0].toUpperCase() + t.status.slice(1)}</Chip>;
}

export function AdvisorDashboard() {
  const { state, update } = useApp();
  const [active, setActive] = useState(state.threads[0]?.id);
  const [reply, setReply] = useState("");
  const t = state.threads.find((x) => x.id === active);
  const act = (status: AdvisorThread["status"]) => {
    if (!t) return;
    if (status === "answered" && !reply.trim()) { toast.error("Write a reply first."); return; }
    update((s) => ({ ...s, threads: s.threads.map((x) => x.id === t.id ? { ...x, status, reply: reply || (status === "escalated" ? "Escalated to clinical lead for educational review." : x.reply) } : x) }), { type: "advisor_" + status, detail: t.id });
    setReply(""); toast.success(status === "answered" ? "Demo reply saved locally" : "Demo escalation saved locally");
  };
  return (
    <div>
      <PageHeader eyebrow="Advisor view — local demonstration" title="Learner queries" intro="No real mentor service or supervisor sign-off is connected. Asynchronous educational support only — never emergency clinical advice." />
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Panel color="purple" title="Queue" icon={Inbox}>
          <ul className="space-y-2">
            {state.threads.map((x) => (
              <li key={x.id}><button onClick={() => setActive(x.id)} className={cn("w-full rounded-xl border p-3 text-left", active === x.id ? "border-primary bg-primary-soft" : "hover:border-primary/50")}>
                <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-navy">{x.learner}</span><ThreadStatus t={x} /></div>
                <p className="text-xs text-muted-foreground">{x.decision} · {fmtDate(x.submitted)}</p>
              </button></li>
            ))}
          </ul>
        </Panel>
        {t && (
          <Panel color="purple" key={t.id}>
            <div className="flex flex-wrap items-center gap-2"><Chip tone="alert">Fictional case</Chip><Chip tone="primary">{t.caseTitle}</Chip><Chip>Step: {t.decision}</Chip></div>
            <div className="mt-3 rounded-xl bg-muted p-3 text-sm"><p className="font-semibold text-navy">Case context</p><p className="text-muted-foreground">{t.caseContext ?? "Legacy fictional case: clinic BP 158/94, HBPM 136/84. Postural symptoms, tamsulosin and ibuprofen exposure."}</p></div>
            <dl className="mt-3 grid gap-3 sm:grid-cols-3">
              {[["What I think is happening", t.thinking], ["What I would do", t.wouldDo], ["What I am unsure about", t.unsure]].map(([k, v]) => (
                <div key={k} className="rounded-xl border p-3"><dt className="text-xs font-bold uppercase text-primary">{k}</dt><dd className="mt-1 text-sm text-navy">{v || "—"}</dd></div>
              ))}
            </dl>
            {t.reply && <div className="mt-3 rounded-xl border-l-4 border-primary bg-primary-soft/50 p-3 text-sm"><strong className="text-navy">Response:</strong> {t.reply}</div>}
            {t.status === "pending" && (
              <div className="mt-4 space-y-2">
                <Textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Coach the learner's reasoning…" aria-label="Reply" />
                <div className="flex gap-2"><Button onClick={() => act("answered")}><CheckCircle2 /> Send reply</Button><Button variant="alert" onClick={() => act("escalated")}><ArrowUpRight /> Escalate</Button></div>
              </div>
            )}
            <p className="mt-4 text-xs text-muted-foreground">Audit: all advisor actions are logged with timestamp and advisor ID.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

function heat(v: number) {
  if (v >= 80) return "bg-success-strong text-success-foreground";
  if (v >= 65) return "bg-primary text-primary-foreground";
  if (v >= 50) return "bg-chart-4 text-navy";
  return "bg-destructive-soft text-destructive";
}

export function SupervisorDashboard() {
  const { state } = useApp();
  const avgAssess = Math.round(cohort.reduce((a, c) => a + c.assessment, 0) / cohort.length);
  return (
    <div>
      <PageHeader eyebrow="Supervisor view — demonstration" title="Cohort overview – Hypertension pathway" intro="Illustrative cohort data, not verified supervisor sign-off. No patient-identifiable information is collected." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Learners" value={cohort.length} />
        <Stat label="Cases completed" value={cohort.reduce((a, c) => a + c.cases, 0)} />
        <Stat label="Avg assessment" value={`${avgAssess}%`} sub="Pass mark 80%" />
        <Stat label="Missions evidenced" value={cohort.reduce((a, c) => a + c.missions, 0)} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Panel color="purple" title="Competency heatmap" icon={Users}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-separate border-spacing-1 text-xs">
              <thead><tr><th className="text-left font-semibold text-muted-foreground">Learner</th>{competencies.map((c) => <th key={c.id} className="font-semibold text-muted-foreground">{c.name}</th>)}</tr></thead>
              <tbody>{cohort.map((l) => (
                <tr key={l.id}><td className="pr-2 font-semibold text-navy">{l.name}</td>{competencies.map((c) => { const v = l.scores[c.id as keyof typeof l.scores]; return <td key={c.id} className={cn("rounded-md py-2 text-center font-bold", v===undefined?"bg-muted text-muted-foreground":heat(v))}>{v??"—"}</td>; })}</tr>
              ))}</tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><span className="size-3 rounded bg-success-strong" />≥80</span><span className="flex items-center gap-1"><span className="size-3 rounded bg-primary" />65–79</span><span className="flex items-center gap-1"><span className="size-3 rounded bg-chart-4" />50–64</span><span className="flex items-center gap-1"><span className="size-3 rounded bg-destructive-soft" />&lt;50</span></div>
        </Panel>
        <div className="space-y-5">
          <Panel color="red" title="Needing support" icon={AlertTriangle}>
            <ul className="space-y-2 text-sm">{cohort.filter((c) => c.support).map((c) => <li key={c.id} className="rounded-lg bg-destructive-soft p-2.5"><strong className="text-navy">{c.name}</strong><span className="block text-xs text-destructive">Safety-netting below 60 · assessment {c.assessment}%</span></li>)}</ul>
          </Panel>
          <Panel title="Advisor interventions" icon={ShieldCheck}>
            <ul className="space-y-1.5 text-sm">
              {(["pending", "answered", "escalated"] as const).map((s) => <li key={s} className="flex justify-between"><span className="capitalize">{s}</span><strong className="text-navy">{state.threads.filter((t) => t.status === s).length}</strong></li>)}
            </ul>
          </Panel>
          <Panel color="gold" title="Assessment performance">
            <ul className="space-y-2 text-sm">{cohort.map((c) => <li key={c.id}><div className="flex justify-between"><span>{c.name}</span><span className={c.assessment >= 80 ? "font-bold text-success-strong" : "font-bold text-destructive"}>{c.assessment}%</span></div></li>)}</ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
