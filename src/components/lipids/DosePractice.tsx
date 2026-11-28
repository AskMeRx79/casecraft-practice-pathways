import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { dosePractice, doseScenarios, getLipidDrug, intensityBands, intensityChoices, scenarioDrugs, scoreDoseChoice, type DoseAnswer, type DoseScore, type LipidDrugId } from "@/lib/lipid-drugs";
import { cn } from "@/lib/utils";
import { GlossCard } from "../GlossCard";
import { Emphasis } from "../Emphasis";
import { Button } from "../ui/button";
import { isDraftTopic, partIsDraft } from "@/lib/topics";
import { DraftBadge } from "../Topics";
import { BandDot, Disclosure, DrugDetail, ExtLink, IntensityGuide, chipBtn, chipBtnOn, focusRing } from "./LipidKit";

// Lipids "Dose practice" section on the Lipids topic page (below the case lists): the statin intensity
// guide (collapsed; tap a drug for detail) and a short exercise — intensity → drug → dose from tappable
// chips, instant deterministic feedback (scoreDoseChoice), retry. Nothing here is saved or scored as a case.

export function DosePractice() {
  const [drug, setDrug] = useState<LipidDrugId>();
  const select = (d: LipidDrugId) => setDrug((cur) => (cur === d ? undefined : d));
  return (
    <section id="dose-practice" aria-labelledby="dose-practice-title" data-dose-practice className="mt-8 scroll-mt-4 border-t pt-6">
      <h2 id="dose-practice-title" className="text-2xl font-bold">{dosePractice.title} · {doseScenarios.length} scenarios</h2>
      {(isDraftTopic("lipids") || partIsDraft(dosePractice)) && <DraftBadge className="mt-1" />}
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Short practice between cases: choose the intensity, then the statin, then the dose. Not part of case progress.</p>
      <Disclosure id="dose-practice-intensity" label="Statin intensity guide" openLabel="Hide statin intensity guide">
        <IntensityGuide selected={drug} onSelect={select} />
        {drug && <DrugDetail drug={drug} onClose={() => setDrug(undefined)} />}
      </Disclosure>
      <Practice />
    </section>
  );
}

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <fieldset className="mt-3">
    <legend className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-navy"><span className="grid size-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{n}</span>{title}</legend>
    <div className="flex flex-wrap gap-2">{children}</div>
  </fieldset>
);

function Practice() {
  const [sid, setSid] = useState(doseScenarios[0]!.id);
  const [answer, setAnswer] = useState<DoseAnswer>({});
  const [result, setResult] = useState<DoseScore>();
  const s = doseScenarios.find((x) => x.id === sid)!;
  const reset = () => { setAnswer({}); setResult(undefined); };
  const pick = (patch: DoseAnswer) => { setResult(undefined); setAnswer((a) => ({ ...a, ...patch })); };
  const label = (i: string) => intensityBands.find((b) => b.id === i)!.label;
  return (
    <div className="mt-3">
      <div role="group" aria-label="Scenarios" className="mb-3 flex flex-wrap gap-2">
        {doseScenarios.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={x.id === sid} onClick={() => { setSid(x.id); reset(); }} className={cn(chipBtn, x.id === sid && chipBtnOn)}>
            {i + 1} · {x.title}
          </button>
        ))}
      </div>
      <GlossCard color="blue" data-scenario={s.id} aria-labelledby="scenario-title" className="p-4">
        <h3 id="scenario-title" className="text-base font-extrabold text-navy">{s.title}</h3>
        <p className="text-base leading-snug"><Emphasis text={s.vignette} /></p>
        <Step n={1} title="Intensity">
          {intensityChoices.map((i) => (
            <button key={i} type="button" data-choice={`intensity-${i}`} aria-pressed={answer.intensity === i} onClick={() => pick({ intensity: i })} className={cn(chipBtn, answer.intensity === i && chipBtnOn)}>
              <BandDot i={i} />{label(i)}
            </button>
          ))}
        </Step>
        {answer.intensity && <Step n={2} title="Statin">
          {scenarioDrugs.map((d) => (
            <button key={d} type="button" data-choice={`drug-${d}`} aria-pressed={answer.drug === d} onClick={() => pick({ drug: d, mg: undefined })} className={cn(chipBtn, answer.drug === d && chipBtnOn)}>
              {getLipidDrug(d).name}
            </button>
          ))}
        </Step>}
        {answer.drug && <Step n={3} title="Dose (once daily)">
          {getLipidDrug(answer.drug).strengths.map((mg) => (
            <button key={mg} type="button" data-choice={`dose-${mg}`} aria-pressed={answer.mg === mg} onClick={() => pick({ mg })} className={cn(chipBtn, "min-w-16 justify-center", answer.mg === mg && chipBtnOn)}>
              {mg} mg
            </button>
          ))}
        </Step>}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button className="min-h-11" disabled={!answer.intensity || !answer.drug || answer.mg === undefined} onClick={() => setResult(scoreDoseChoice(s.id, answer))}>Check answer</Button>
          {(answer.intensity || result) && <Button variant="outline" className="min-h-11" onClick={reset}><RotateCcw /> Try again</Button>}
        </div>
        <div role="status" aria-live="polite">
          {result && <Feedback r={result} />}
        </div>
      </GlossCard>
    </div>
  );
}

function Feedback({ r }: { r: DoseScore }) {
  const Icon = r.correct ? CheckCircle2 : XCircle;
  return (
    <GlossCard color={r.correct ? "emerald" : "red"} data-feedback={r.correct ? "correct" : "incorrect"} className="mt-3 p-4">
      <p className="flex items-start gap-2 text-base font-semibold">
        <Icon className={cn("mt-0.5 size-5 shrink-0", r.correct ? "text-success" : "text-destructive")} aria-hidden />
        <span><Emphasis text={r.feedback} /></span>
      </p>
      <ul className="mt-2 flex flex-wrap gap-1.5 text-xs" aria-label="Steps">
        {(["intensity", "drug", "dose"] as const).map((k) => <li key={k} className={cn("rounded-full px-2 py-0.5 font-semibold", r.steps[k] ? "bg-success-soft text-success-strong" : "bg-destructive-soft text-destructive")}>{k === "drug" ? "Statin" : k[0]!.toUpperCase() + k.slice(1)} {r.steps[k] ? "✓" : "✗"}</li>)}
      </ul>
      <p className="mt-2 text-sm"><span className="font-bold text-navy">Why: </span><Emphasis text={r.why} /></p>
      <p className="text-xs text-muted-foreground">Source: {r.source}</p>
      <ExtLink href={r.bnfUrl} className={cn("text-sm", focusRing)}>See in BNF</ExtLink>
    </GlossCard>
  );
}
