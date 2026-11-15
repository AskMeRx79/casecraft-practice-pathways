import { Link } from "@tanstack/react-router";
import { Clock, BookOpen, Stethoscope, ChevronDown, ExternalLink } from "lucide-react";
import { Chip, Panel, Pictogram } from "@/components/kit";
import { Button } from "@/components/ui/button";

const facts = [["Age", "60"], ["History", "Type 2 diabetes, CKD"], ["ACR", "85 mg/mmol"], ["eGFR", "48"], ["Potassium", "4.4 mmol/L"], ["Current", "Amlodipine 5 mg"], ["Clinic BP", "154/92"], ["HBPM", "146/88"]];
const glance = [["CKD + hypertension + ACR >30 mg/mmol, or CKD + diabetes + ACR ≥3 mg/mmol", "Offer ACEi/ARB"], ["ACR ≥70", "Target <130/80"], ["Start or increase", "Recheck U&E/K 1–2 weeks"], ["Never", "Combine ACEi + ARB"]];
const sections: { title: string; refs: string; points: string[] }[] = [
  { title: "1. Choose by ACR and diabetes", refs: "NG203 1.6.4–1.6.7", points: ["CKD + hypertension + ACR >30 mg/mmol → offer an ACEi or ARB (titrated to the highest licensed dose the person can tolerate).", "CKD + diabetes + ACR ≥3 mg/mmol → offer an ACEi or ARB.", "ACR ≤30 mg/mmol without diabetes → treat hypertension using the usual NICE NG136 pathway.", "Do not offer a combination of an ACEi and an ARB."] },
  { title: "2. Set the target", refs: "NG203 1.6.1–1.6.2; NG136 targets table", points: ["ACR <70 mg/mmol → aim for clinic systolic <140 (range 120–139) and diastolic <90 mmHg.", "ACR ≥70 mg/mmol → aim for clinic systolic <130 (range 120–129) and diastolic <80 mmHg.", "Individualise for symptoms, standing BP/postural hypotension, frailty, multimorbidity and tolerance."] },
  { title: "3. Start and monitor", refs: "NG203 1.6.14–1.6.18", points: ["Check baseline serum creatinine/eGFR and potassium before starting.", "Repeat 1–2 weeks after starting and after each dose increase.", "Do not routinely offer an ACEi/ARB if baseline potassium is >5.0 mmol/L; stop if potassium rises to ≥6.0 mmol/L despite addressing other causes."] },
  { title: "4. Respond and step up", refs: "NG203 1.6.19–1.6.21; NG136 1.4", points: ["eGFR falls <25% (or creatinine rises <30%) → repeat the test in 1–2 weeks without changing the dose.", "Creatinine rises ≥30% or eGFR falls ≥25% → assess volume depletion, NSAIDs and other nephrotoxic causes, and follow NG203 (stop or reduce dose if no other cause; seek renal advice where indicated).", "Still above target → use NG136 stepwise add-on guidance; seek specialist renal advice where indicated."] },
];
const sources = [["NICE NG203 · CKD 1.6", "https://www.nice.org.uk/guidance/ng203/chapter/recommendations"], ["NICE NG136 · 1.4 & targets", "https://www.nice.org.uk/guidance/ng136/chapter/recommendations"]];

export function CkdLearnPanel() {
  return (
    <div className="space-y-5">
      <Panel color="blue">
        <div className="flex flex-wrap items-start gap-3">
          <Pictogram icon={Stethoscope} />
          <div className="min-w-0 flex-1">
            <Chip tone="primary">Case scenario · fictional</Chip>
            <h2 className="mt-2 text-xl font-bold">Albuminuria Changes the Context</h2>
            <p className="text-sm text-muted-foreground">Existing PracticeLab case</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {facts.map(([k, v]) => <div key={k} className="rounded-lg border bg-card p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold text-navy">{v}</dd></div>)}
        </dl>
        <p className="mt-4 rounded-lg border-l-4 border-primary bg-primary-soft/50 p-3 text-sm font-medium text-navy">Your turn: which treatment would you choose, what BP target applies, and what monitoring is needed?</p>
        <Button asChild className="mt-4"><Link to="/practicelab/hypertension/$caseId" params={{ caseId: "albuminuric-ckd" }}>Open CKD case</Link></Button>
      </Panel>

      <Panel color="gold">
        <div className="flex flex-wrap items-start gap-3">
          <Pictogram icon={BookOpen} tone="gold" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5"><Chip tone="warn">Clinical Refresher</Chip><Chip><Clock className="size-3" /> 14 min</Chip></div>
            <h2 className="mt-2 text-xl font-bold">CKD and hypertension: match ACR to treatment</h2>
          </div>
        </div>
        <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-navy">At a glance</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {glance.map(([k, v]) => <div key={k} className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">{k}</p><p className="font-bold text-navy">{v}</p></div>)}
        </div>
        <div className="mt-4 space-y-2">
          {sections.map((s) => (
            <details key={s.title} className="group rounded-lg border bg-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 font-semibold text-navy focus-visible:outline-2 focus-visible:outline-primary">
                <span>{s.title}</span><ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="border-t px-3 pb-3 pt-2">
                <ul className="list-disc space-y-1 pl-5 text-sm">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
                <p className="mt-2 text-xs text-muted-foreground">{s.refs}</p>
              </div>
            </details>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="font-semibold text-navy">Sources:</span>
          {sources.map(([l, u]) => <a key={u} href={u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline">{l}<ExternalLink className="size-3" aria-hidden /></a>)}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Educational support, not a substitute for clinical judgement · educator review pending.</p>
      </Panel>
    </div>
  );
}
