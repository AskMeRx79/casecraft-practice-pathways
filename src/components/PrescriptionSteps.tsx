import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { PrescriptionPaper } from "./PrescriptionPaper";
import { prescribingSummary } from "./PrescribingDebrief";
import type { PrescribingAttempt } from "@/lib/prescribing";
import { monographById } from "@/lib/data";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, ChevronRight, ClipboardList, ExternalLink, FlaskConical, Link2, Pencil, Plus, Search, ShieldCheck, Trash2, User, X } from "lucide-react";
import { emptyFollowUp, followUpComplete, followUpFields, followUpHow, followUpWhat, followUpWhen, followUpWho, resourcesFor, safetyRows, statusLabel, type FollowUp, type PlanResource } from "@/lib/care-plan";
import { patientRecords } from "@/lib/assessment-pilot";
import { PatientRecordView } from "./CoachedFlow";
import { catalogueSources, catalogueMedicine, describeProduct, doseUnits, durations, emptyProduct, frequencies, productComplete, quantityCheck, routes, searchCatalogue, type RxProduct } from "@/lib/medicine-catalogue";
import { type PathwayCase } from "@/lib/data";
import { useApp } from "@/lib/store";
import { emptyPrescription, markPrescription, safetyChecksFor, type PrescriptionDraft } from "@/lib/prescribing";
import { pregnancyRelevantFor } from "@/lib/academy-rebuild";
import { getFormulary, coachIntervention, exceptionReasons } from "@/lib/formulary";
import { cn } from "@/lib/utils";
import { DecisionCard } from "./GlossCard";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { PrescribingDebrief } from "./PrescribingDebrief";

// Simplified hypertension prescription pad: four short steps, choices instead of free text. The choices write
// the same PrescriptionDraft fields the deterministic marking reads (src/lib/prescribing.ts), so the safety
// rules are unchanged. No exact dose is entered or approved: the learner commits to checking the BNF/SPC.

const selectClass = "mt-1 w-full rounded-lg border bg-card p-2 text-sm";
export const padSteps = ["Plan", "Safety checks", "Follow-up", "Counsel and record"] as const;
const VERIFY = "verify in the BNF/SPC";
const SEP = "; ";

const planLabels: Record<string, string> = { initiate: "Start a medicine", titrate: "Change the dose", "stop/change": "Stop or switch a medicine", monitor: "No new medicine: monitor", refer: "Refer" };
const drugs = ["none", "ramipril", "losartan", "amlodipine", "nifedipine", "indapamide", "spironolactone", "doxazosin", "bisoprolol", "labetalol", "methyldopa"];
const checkLabels: Record<string, string> = { allergy: "Allergies", contraindications: "Contraindications", kidney: "Kidney function (eGFR)", potassium: "Potassium", sodium: "Sodium", pregnancy: "Pregnancy", interactions: "Interactions, including over-the-counter medicines", standing: "Standing BP and falls risk", scope: "Within my scope of practice", formulary: "Local formulary" };
const referralLabels: Record<string, string> = { planned: "Planned review in the practice", specialist: "Specialist referral", "within-7-days": "Review within 7 days", "same-day-specialist": "Same-day specialist assessment", "same-day-supply": "Same-day supply check with the pharmacy", "urgent-obstetric": "Urgent obstetric assessment", "prescriber-SALT": "Prescriber and speech and language therapy review" };
const reviewDays = [[1, "Today or tomorrow"], [3, "Within 3 days"], [7, "Within 1 week"], [14, "In 2 weeks"], [28, "In 4 weeks"], [90, "In 3 months"]] as const;
export const monitorOptions = ["BP", "Renal function (U&Es)", "Potassium", "Sodium", "Standing BP", "Symptoms and side effects"];
const owners = ["GP practice review with a named clinician", "Practice pharmacist clinic", "Community pharmacy BP check, reported to the practice", "Specialist team, with the practice informed"];
const baseTargets = ["Clinic below 140/90", "Home average below 135/85", "Clinic below 130/80 (CKD with ACR 70 or more)", "Clinic below 150/90 (aged 80 and over)", "Guided by standing BP (postural hypotension or frailty)"];
const baseCounselling = ["Take it every day (adherence)", "Dizziness on standing", "Ankle swelling", "Avoid NSAIDs such as ibuprofen", "Dehydration and sick-day guidance", "Blood test monitoring", "Falls and getting up slowly", "Headache or visual symptoms", "When to seek urgent help", "Chest pain or confusion: call 999"];
const baseRecord = ["BP readings and target", "Shared decision and preferences", "Self-reported family origin", "Safety checks completed", "Monitoring and follow-up plan"];

export const targetOptions = (caseId: string) => pregnancyRelevantFor(caseId) && caseId.includes("pregnancy") ? [...baseTargets, "Below 135/85 (hypertension in pregnancy)"] : baseTargets;
export const counsellingOptions = (caseId: string) => [...baseCounselling, ...(caseId.includes("pregnancy") ? ["Pregnancy plans and specialist review"] : []), ...(caseId === "supply-shortage" ? ["Supply: what to do before doses run out"] : []), ...(caseId === "carehome-dysphagia" ? ["Swallowing and how medicines are given"] : [])];
export const recordOptions = (caseId: string) => [...baseRecord, ...(caseId === "supply-shortage" ? ["Product and supply position"] : []), ...(caseId === "pregnancy-26" ? ["Obstetric contact at 26 weeks"] : []), ...(caseId === "carehome-dysphagia" ? ["MAR and SALT plan"] : [])];

const picked = (text: string) => text.split(SEP).filter(Boolean);
const toggle = (text: string, option: string) => { const now = picked(text); return (now.includes(option) ? now.filter((x) => x !== option) : [...now, option]).join(SEP); };

function Chips({ legend, options, value, onChange }: { legend: string; options: string[]; value: string; onChange: (v: string) => void }) {
  const now = picked(value);
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => <button key={o} type="button" role="checkbox" aria-checked={now.includes(o)} onClick={() => onChange(toggle(value, o))} className={cn("min-h-10 rounded-full border px-3 py-1.5 text-left text-sm", now.includes(o) ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{o}</button>)}
      </div>
    </fieldset>
  );
}
function Select({ label, value, onChange, options, placeholder = "Choose" }: { label: string; value: string; onChange: (v: string) => void; options: (string | [string, string])[]; placeholder?: string }) {
  return <label className="mt-3 block text-sm font-semibold">{label}<select aria-label={label} className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}><option value="">{placeholder}</option>{options.map((o) => { const [v, l] = typeof o === "string" ? [o, o] : o; return <option key={v} value={v}>{l}</option>; })}</select></label>;
}

const fieldClass = "w-full rounded-lg border bg-card p-2 text-sm disabled:opacity-50";
const hintClass = "rounded-lg border border-dashed p-2 text-sm text-muted-foreground";
/** One pad row: the label on the left, the field on the right (stacked on a phone). */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1 sm:grid-cols-[190px_1fr] sm:gap-3"><div className="rounded-lg bg-muted px-3 py-2 text-sm font-bold text-navy sm:self-start">{label}</div><div className="min-w-0">{children}</div></div>;
}

/** Type-ahead medicine search over the Flexylen catalogue. Results are ranked only by what is typed. */
function MedicineSearch({ onSelect }: { onSelect: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const results = searchCatalogue(q);
  const choose = (id: string) => { onSelect(id); setQ(""); };
  return (
    <div className="relative mt-1" data-medicine-search>
      <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden />
      <input role="combobox" aria-label="Search for a medicine" aria-expanded={results.length > 0} aria-controls="medicine-results" aria-autocomplete="list" autoComplete="off" className="w-full rounded-lg border bg-card p-2 pl-9 text-base" placeholder="Start typing a medicine name, e.g. aml" value={q}
        onChange={(e) => { setQ(e.target.value); setActive(0); }}
        onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(i + 1, results.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); } else if (e.key === "Enter" && results[active]) { e.preventDefault(); choose(results[active]!.id); } else if (e.key === "Escape") setQ(""); }} />
      {q.trim() && <ul id="medicine-results" role="listbox" aria-label="Matching medicines" className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border bg-card shadow-lg">
        {results.map((m, i) => <li key={m.id} role="option" aria-selected={i === active} className={cn("flex cursor-pointer flex-wrap items-baseline justify-between gap-2 p-3", i === active && "bg-primary-soft")} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(m.id)}><span className="font-semibold text-navy">{m.name}</span><span className="text-xs text-muted-foreground">{m.drugClass}</span></li>)}
        {results.length === 0 && <li className="p-3 text-sm text-muted-foreground">No match in the Flexylen catalogue.</li>}
      </ul>}
    </div>
  );
}

function ResourceCards({ items }: { items: PlanResource[] }) {
  if (!items.length) return null;
  return <div data-plan-resources><h4 className="mt-5 text-lg font-bold">Resources for this plan</h4><ul className="mt-2 space-y-2">{items.map((r) => <li key={r.id}><a href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border bg-card p-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Link2 className="size-4" aria-hidden /></span><span className="min-w-0 flex-1"><span className="block font-semibold text-primary">{r.title} · {r.source} <ExternalLink className="inline size-3.5" aria-hidden /></span><span className="block text-sm text-muted-foreground">{r.why}</span></span><ChevronRight className="size-4 text-muted-foreground" aria-hidden /></a></li>)}</ul></div>;
}

export function PrescriptionSteps({ c, catalogue, practice = "practice", onContinue, continueLabel = "Finish the case" }: { c: PathwayCase; continueLabel?: string; /** Draft pilot: type-ahead catalogue search; the learner chooses strength, dose, frequency, duration and quantity. */ catalogue?: boolean; /** Draft pilot: "assessment" holds the matched patient resources back until after submission. */ practice?: "practice" | "assessment"; /** Own-page mode: the result replaces the form, and this moves on from it. */ onContinue?: () => void }) {
  const { state, update } = useApp();
  const d = state.prescriptionDrafts[c.id] ?? emptyPrescription();
  const f = getFormulary(state.formularyId);
  const [step, setStep] = useState(0);
  const [showFeedback, setShowFeedback] = useState(true);
  const topRef = useRef<HTMLElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const attempts = state.prescribingAttempts.filter((a) => a.caseId === c.id);
  const last = attempts.at(-1);
  const preg = pregnancyRelevantFor(c.id);
  const rx = d.drug !== "none";
  const needsException = coachIntervention(d.drug, f) || ["supply-shortage", "carehome-dysphagia"].includes(c.id) || (c.id.includes("pregnancy") && rx);

  const save = (next: PrescriptionDraft) => update((s) => ({ ...s, prescriptionDrafts: { ...s.prescriptionDrafts, [c.id]: next } }));
  const set = <K extends keyof PrescriptionDraft>(k: K, v: PrescriptionDraft[K]) => save({ ...d, [k]: v });
  const setVerify = (on: boolean) => save({ ...d, doseVerified: on, dose: on ? VERIFY : "", strength: on ? VERIFY : "", frequency: on ? VERIFY : "", route: "oral" });
  const exc = d.exception;
  const setExc = (patch: Partial<typeof exc>) => set("exception", { ...exc, ...patch });
  const go = (n: number) => { setStep(n); topRef.current?.scrollIntoView?.({ block: "start", behavior: "instant" }); topRef.current?.focus(); };
  const med = catalogue ? catalogueMedicine(d.drug) : undefined;
  const product = d.product ?? emptyProduct();
  const setProduct = (patch: Partial<RxProduct>) => set("product", { ...product, ...patch });
  const [mode, setMode] = useState<"prescribe" | "none">(() => (rx || ["initiate", "titrate"].includes(d.plan) || !d.plan ? "prescribe" : "none"));
  // The medicine page cannot be left with a half-written item: the pad would show a medicine with no strength or dose.
  const blockNext = catalogue && step === 0 && mode === "prescribe" && (!rx || !productComplete(d.product));
  const switchMode = (m: "prescribe" | "none") => { if (m === mode) return; setMode(m); save({ ...d, plan: "", ...(m === "none" ? { drug: "none", product: emptyProduct(), doseVerified: false } : {}) }); };
  const [openCheck, setOpenCheck] = useState<string | null>(null);
  const [viewCase, setViewCase] = useState(false);
  const revealed = state.cases[c.id]?.revealed ?? [];
  const reveal = (id: string) => update((s) => { const p = s.cases[c.id]; return !p || p.revealed.includes(id) ? s : { ...s, cases: { ...s.cases, [c.id]: { ...p, revealed: [...p.revealed, id] } } }; });
  const rows = catalogue ? safetyRows(c, safetyChecksFor(c.id), revealed, d.checks) : [];
  const followUps = d.followUps?.length ? d.followUps : [emptyFollowUp()];
  const setFollowUps = (items: FollowUp[]) => save({ ...d, followUps: items, ...followUpFields(items) });
  const resources = catalogue ? resourcesFor(d.followUps) : [];
  const screens = catalogue ? [...padSteps, "Review"] : [...padSteps];
  const prescriberLine = [state.settings.learnerName || "You", state.settings.profession || "Prescriber in training"].join(" · ");
  const submit = () => {
    const base: PrescriptionDraft = { ...d, indication: d.indication || `Hypertension: ${c.title}`, route: "oral" };
    // Catalogue mode: record what the learner chose. The marking still requires the BNF/SPC check; it does not approve a dose.
    const draft: PrescriptionDraft = catalogue && rx ? { ...base, route: (product.route ?? "").toLowerCase(), formulation: product.form, strength: `${product.strength}${d.doseVerified ? ` (${VERIFY})` : ""}`, dose: `${product.units} ${product.unit}${d.doseVerified ? ` (${VERIFY})` : ""}`, frequency: `${product.frequency}${d.doseVerified ? ` (${VERIFY})` : ""}`, quantity: product.quantity ? `${product.quantity} ${product.unit}s` : "" } : base;
    const sought = state.cases[c.id]?.revealed ?? [];
    const result = markPrescription(c.id, draft, sought, f);
    update((s) => ({ ...s, prescriptionDrafts: { ...s.prescriptionDrafts, [c.id]: draft }, prescribingAttempts: [...s.prescribingAttempts, { caseId: c.id, at: new Date().toISOString(), draft: structuredClone(draft), sought: [...sought], result }] }), { type: "prescribing_attempt", detail: `${c.title}: ${result.passed ? "safe training completion" : "remediation required"}` });
    setShowFeedback(true);
    setTimeout(() => { resultRef.current?.scrollIntoView?.({ block: "start", behavior: "instant" }); resultRef.current?.focus(); }, 0);
  };

  const done = [Boolean(d.plan) && d.clinicalReason.trim().length >= 20 && (!rx || (d.doseVerified && (!catalogue || productComplete(d.product)))), safetyChecksFor(c.id).every((x) => d.checks.includes(x)), d.monitorDays > 0 && Boolean(d.monitoring && d.followup && d.target && d.referral), d.shared && Boolean(d.counselling && d.documentation)];

  return (
    <section ref={topRef} tabIndex={-1} className="space-y-5" aria-label="Simulated prescription pad" data-pad-step={step}>
      {!catalogue && <div className="border-y-2 border-destructive py-3 text-center font-extrabold text-destructive">TRAINING SIMULATION — NOT A VALID PRESCRIPTION</div>}
      {catalogue ? <>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-soft px-4 py-3" data-pad-patient>
          <p className="flex flex-wrap items-center gap-3 font-bold text-navy"><User className="size-5 text-primary" aria-hidden />{c.patient.name} · {c.patient.age}{patientRecords[c.id] && <button type="button" className="border-l pl-3 font-semibold text-primary underline" aria-expanded={viewCase} onClick={() => setViewCase((v) => !v)}>{viewCase ? "Hide case" : "View case"}</button>}</p>
          <span className="rounded-full bg-card px-3 py-1 text-xs font-bold text-navy" data-pad-mode={practice}>{practice === "assessment" ? "Assessment mode" : "Practice mode"}</span>
        </div>
        {viewCase && patientRecords[c.id] && <PatientRecordView c={c} record={patientRecords[c.id]!} />}
        {!(onContinue && last && showFeedback) && <ol className="flex items-start" aria-label="Prescribing steps">
          {padSteps.map((label, i) => { const current = i === Math.min(step, padSteps.length - 1) && step < padSteps.length; const ticked = done[i] && !current; return <li key={label} className="relative flex flex-1 flex-col items-center">
            {i > 0 && <span className={cn("absolute right-1/2 top-4 h-0.5 w-full", done[i - 1] ? "bg-success" : "bg-border")} aria-hidden />}
            <button type="button" aria-current={current ? "step" : undefined} aria-label={`${i + 1}. ${label}`} onClick={() => go(i)} className="relative z-[1] flex flex-col items-center gap-1"><span className={cn("grid size-8 place-items-center rounded-full border-2 text-sm font-bold", ticked ? "border-success bg-success text-white" : current ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground")}>{ticked ? <Check className="size-4" aria-hidden /> : i + 1}</span><span className={cn("text-xs sm:text-sm", current ? "font-bold text-primary" : "text-muted-foreground")}>{label === "Counsel and record" ? "Counselling" : label === "Safety checks" ? "Safety" : label}</span></button>
          </li>; })}
        </ol>}
      </> : <>
      <div>
        <h2 className="text-2xl font-bold">Your prescribing plan</h2>
        <p className="mt-1 text-sm text-muted-foreground">{c.patient.name} · {c.patient.age} · {c.title}. Four short steps; you can go back at any time.</p>
      </div>
      {!(onContinue && last && showFeedback) && <ol className="flex flex-wrap gap-2 text-xs" aria-label="Prescribing steps">
        {padSteps.map((label, i) => <li key={label}><button type="button" aria-current={i === step ? "step" : undefined} onClick={() => go(i)} className={cn("rounded-full border px-3 py-1 font-semibold", i === step ? "border-primary bg-primary text-primary-foreground" : done[i] ? "border-success bg-success-soft text-success-strong" : "text-muted-foreground")}>{done[i] && i !== step ? "✓ " : ""}{i + 1}. {label}</button></li>)}
      </ol>}
      </>}
      {!(onContinue && last && showFeedback) && <>
      <div className={cn(catalogue && mode === "prescribe" && "grid items-start gap-5 min-[900px]:grid-cols-[minmax(0,1fr)_21rem]")}>
      <DecisionCard>
        {step === 0 && catalogue && <div data-catalogue-rx data-rx-mode={mode}>
          <div className="mx-auto grid max-w-md grid-cols-2 overflow-hidden rounded-xl border" role="tablist" aria-label="Prescribe or not">
            {([["prescribe", "Prescribe"], ["none", "Do not prescribe"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => switchMode(id)} className={cn("min-h-11 px-3 py-2 text-base font-bold", mode === id ? "bg-primary text-primary-foreground" : "bg-card text-navy")}>{label}</button>)}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3"><h3 className="border-l-4 border-success pl-3 text-2xl font-extrabold">{mode === "prescribe" ? "Prescription pad" : "Do not prescribe"}</h3><span className="rounded-lg border-2 border-primary px-2 py-0.5 text-xs font-extrabold tracking-wide text-primary">SIMULATION ONLY</span></div>
          {mode === "prescribe" ? <div className="mt-4 space-y-2">
            <Row label="Simulated patient"><p className="rounded-lg border bg-muted/40 p-2 text-sm">{c.patient.name} · {c.patient.age} · {c.patient.sex} · fictional</p></Row>
            <Row label="Action"><select aria-label="Action" className={fieldClass} value={d.plan} onChange={(e) => set("plan", e.target.value)}><option value="">Select an action</option><option value="initiate">Start a new medicine</option><option value="titrate">Change the dose of a current medicine</option><option value="stop/change">Switch to a different medicine</option></select></Row>
            <Row label="Medicine">{rx ? <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-2" data-selected-medicine={d.drug}><p><span className="font-bold text-navy">{med?.name ?? d.drug}</span> <span className="text-sm text-muted-foreground">{med?.drugClass}</span></p><Button type="button" size="sm" variant="ghost" onClick={() => save({ ...d, drug: "none", product: emptyProduct(), doseVerified: false })}><X aria-hidden />Change medicine</Button></div> : <MedicineSearch onSelect={(id) => save({ ...d, drug: id, product: emptyProduct(), doseVerified: false })} />}{med?.note && <p className="mt-1 text-xs text-muted-foreground">{med.note}</p>}{rx && med && <p className="mt-1 text-xs text-muted-foreground" data-catalogue-sources>{monographById(med.id) && <><Link className="font-semibold text-primary underline" to="/monographs/$drugId" params={{ drugId: med.id }} data-monograph-link>Flexylen monograph</Link> · </>}Check the product: {catalogueSources(med.name).map((x, i) => <span key={x.title}>{i > 0 && " · "}<a className="font-semibold text-primary underline" href={x.url} target="_blank" rel="noreferrer">{x.title}</a></span>)}</p>}</Row>
            <Row label="Strength and form">{!rx ? <p className={hintClass}>Choose a medicine first</p> : med?.products.map((pr) => <div key={pr.form} className="mb-1"><p className="text-xs text-muted-foreground">{pr.form}</p><div className="mt-1 flex flex-wrap gap-2" role="radiogroup" aria-label={pr.form}>{pr.strengths.map((st) => { const on = product.form === pr.form && product.strength === st; return <button key={st} type="button" role="radio" aria-checked={on} aria-label={`${pr.form} ${st}`} onClick={() => setProduct({ form: pr.form, unit: pr.unit, strength: st })} className={cn("min-h-10 rounded-full border px-3 py-1.5 text-sm", on ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{st}</button>; })}</div></div>)}</Row>
            <Row label="Dose and frequency"><div className="grid gap-2 sm:grid-cols-2"><select aria-label="Dose" disabled={!rx} className={fieldClass} value={product.units} onChange={(e) => setProduct({ units: e.target.value })}><option value="">Select dose</option>{doseUnits.map(([l]) => <option key={l} value={l}>{l} {product.unit || "tablet"}{l === "One" || l === "Half" ? "" : "s"}</option>)}</select><select aria-label="Frequency" disabled={!rx} className={fieldClass} value={product.frequency} onChange={(e) => setProduct({ frequency: e.target.value })}><option value="">Select frequency</option>{frequencies.map(([l]) => <option key={l} value={l}>{l}</option>)}</select></div></Row>
            <Row label="Route"><select aria-label="Route" disabled={!rx} className={fieldClass} value={product.route ?? ""} onChange={(e) => setProduct({ route: e.target.value })}><option value="">Select route</option>{routes.map((r) => <option key={r} value={r}>{r}</option>)}</select></Row>
            <Row label="Duration"><select aria-label="Duration" disabled={!rx} className={fieldClass} value={product.days} onChange={(e) => setProduct({ days: e.target.value })}><option value="">Select duration</option>{durations.map((n) => <option key={n} value={n}>{n} days</option>)}</select></Row>
            <Row label="Quantity"><input aria-label="Quantity" type="number" inputMode="numeric" min={1} disabled={!rx} className={fieldClass} value={product.quantity} onChange={(e) => setProduct({ quantity: e.target.value })} placeholder={`Enter quantity (${product.unit || "tablet"}s)`} /></Row>
            <Row label="Patient directions"><Textarea aria-label="Patient directions" disabled={!rx} rows={2} value={product.directions ?? ""} onChange={(e) => setProduct({ directions: e.target.value })} placeholder="Enter patient directions, as they would appear on the label" /></Row>
            <Row label="Reason"><Textarea aria-label="Your reason" rows={2} value={d.clinicalReason} onChange={(e) => set("clinicalReason", e.target.value)} placeholder="Why this prescription suits this patient" /></Row>
            <label className="flex items-start gap-2 pt-2 text-sm"><input type="checkbox" className="mt-1" disabled={!rx} checked={d.doseVerified} onChange={(e) => set("doseVerified", e.target.checked)} />I have checked this strength, dose and frequency in the current BNF/SPC for this patient.</label>
          </div> : <div className="mt-4 space-y-2">
            <Row label="Reason for decision"><select aria-label="Reason for decision" className={fieldClass} value={d.plan} onChange={(e) => set("plan", e.target.value)}><option value="">Select a reason</option><option value="stop/change">A current medicine needs stopping or changing first</option><option value="monitor">More information or monitoring is needed first</option><option value="refer">This needs referral or specialist advice</option></select></Row>
            <Row label="What will you do instead?"><Textarea aria-label="Your reason" rows={3} value={d.clinicalReason} onChange={(e) => set("clinicalReason", e.target.value)} placeholder="Outline the alternative plan (e.g. advice, stopping a medicine, or other action)" /></Row>
            <p className="pt-1 text-xs text-muted-foreground">Safety checks, follow-up or escalation, and safety-netting come next.</p>
          </div>}
        </div>}
        {step === 0 && !catalogue && <div>
          <h3 className="text-lg font-bold">1. What is your plan?</h3>
          {c.id === "severe-bp" && <Select label="Encounter variant" value={d.variant ?? "base"} onChange={(v) => set("variant", v || "base")} options={[["base", "No same-day red flags or target organ damage"], ["red-flags", "New chest pain and confusion: same-day red flags"]]} />}
          {c.id === "pregnancy-26" && <Select label="Encounter variant" value={d.variant ?? "base"} onChange={(v) => set("variant", v || "base")} options={[["base", "New hypertension at 26 weeks"], ["chronic-ace", "Chronic hypertension: ramipril still prescribed"]]} />}
          <Select label="Action" value={d.plan} onChange={(v) => set("plan", v)} options={Object.entries(planLabels)} />
          <label className="mt-3 block text-sm font-semibold">Medicine<select aria-label="Medicine" className={selectClass} value={d.drug} onChange={(e) => set("drug", e.target.value)}>{drugs.filter((x) => preg || !["labetalol", "methyldopa"].includes(x)).map((x) => <option key={x} value={x}>{x === "none" ? "No new medicine" : x}</option>)}</select></label>
          {rx && <>
            <div className="grid gap-x-3 sm:grid-cols-2">
              <Select label="Formulation" value={d.formulation} onChange={(v) => set("formulation", v)} options={["tablet", "capsule", "modified-release tablet", "oral liquid"]} />
              <Select label="Supply" value={d.quantity} onChange={(v) => set("quantity", v)} options={["28 days", "56 days"]} />
            </div>
            <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={d.doseVerified} onChange={(e) => setVerify(e.target.checked)} />I will check the strength, dose and frequency in the current BNF/SPC for this patient before prescribing. (No dose is entered or approved here.)</label>
          </>}
          <label className="mt-3 block text-sm font-semibold">Your reason, in a sentence<Textarea aria-label="Your reason" className="mt-1 font-normal" rows={2} value={d.clinicalReason} onChange={(e) => set("clinicalReason", e.target.value)} placeholder="Why this plan suits this patient" /></label>
        </div>}

        {step === 1 && <div>
          <h3 className="flex items-center gap-2 text-lg font-bold">{!catalogue && <ShieldCheck className="text-primary" aria-hidden />}{catalogue ? "Safety checks" : "2. What have you checked?"}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{catalogue ? "Open each one to see the evidence, then tick it once you have reviewed it." : "Tick only what you have looked at in this case."}</p>
          {catalogue ? <div data-safety-rows>
            <ul className="mt-3 space-y-2">{rows.map((r) => { const open = openCheck === r.check; const shown = r.action && revealed.includes(r.action.id); return (
              <li key={r.check} className="rounded-xl border bg-card" data-safety-row={r.check} data-safety-status={r.status}>
                <button type="button" aria-expanded={open} className="flex w-full items-center gap-3 p-3 text-left" onClick={() => { setOpenCheck(open ? null : r.check); if (!open && r.action && r.kind === "result") reveal(r.action.id); }}>
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", r.status === "reviewed" ? "bg-success-soft text-success-strong" : "bg-primary-soft text-primary")}>{r.status === "reviewed" ? <Check className="size-5" aria-hidden /> : r.kind === "result" ? <FlaskConical className="size-4" aria-hidden /> : <ClipboardList className="size-4" aria-hidden />}</span>
                  <span className="flex-1 font-bold text-navy">{r.label} · <span className={cn("font-semibold", r.status === "reviewed" ? "text-success-strong" : r.status === "open-result" ? "text-primary" : "text-muted-foreground")}>{statusLabel[r.status]}</span></span>
                  {open ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
                </button>
                {open && <div className="border-t p-3 text-sm">
                  {r.action ? (shown ? <p><span className="font-semibold">{r.action.label}:</span> {r.action.finding}</p> : <><p className="text-muted-foreground">You did not find this out in the consultation.</p><Button className="mt-2" size="sm" variant="outline" onClick={() => reveal(r.action!.id)}>Ask now: {r.action.label}</Button></>) : <p className="text-muted-foreground">{r.note ?? "There is no result to open for this. Confirm that you have considered it."}</p>}
                  {(!r.action || shown) && <label className="mt-3 flex items-center gap-2 font-semibold"><input type="checkbox" aria-label={`Reviewed: ${r.label}`} checked={d.checks.includes(r.check)} onChange={(e) => set("checks", e.target.checked ? [...d.checks, r.check] : d.checks.filter((v) => v !== r.check))} />I have reviewed this</label>}
                </div>}
              </li>); })}</ul>
            <label className="mt-5 block text-lg font-bold">How does this affect your plan?<Textarea aria-label="How this affects your plan" className="mt-2 text-sm font-normal" rows={3} value={d.safetyImpact ?? ""} onChange={(e) => set("safetyImpact", e.target.value)} placeholder="Type your answer here..." /></label>
          </div> : <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {safetyChecksFor(c.id).map((x) => <label key={x} className="flex items-center gap-2 rounded-lg border bg-card p-2 text-sm"><input type="checkbox" checked={d.checks.includes(x)} onChange={(e) => set("checks", e.target.checked ? [...d.checks, x] : d.checks.filter((v) => v !== x))} />{checkLabels[x] ?? x}</label>)}
          </div>}
          {c.id === "supply-shortage" && <Select label="Supply decision" value={d.supplyAction} onChange={(v) => set("supplyAction", v)} options={[["unavailable-preferred", "Repeat the unavailable product"], ["suitable-alternative", "Suitable licensed alternative after checking"], ["verify-escalate", "Check stock and escalate, with a plan to avoid missed doses"], ["unassessed-substitute", "Any substitute, without checking"]]} />}
          {c.id.includes("pregnancy") && <Select label="Pregnancy pathway" value={d.pregnancyAction} onChange={(v) => set("pregnancyAction", v)} options={[["urgent-obstetric", "Urgent obstetric assessment of mother and baby"], ["preconception-review", "Specialist pre-conception review of treatment"], ["continue-ace", "Continue the ACE inhibitor or ARB as usual"], ["routine", "Routine adult review"]]} />}
          {c.id === "carehome-dysphagia" && <>
            <Select label="Administration decision" value={d.administration} onChange={(v) => set("administration", v)} options={[["SALT-prescriber-plan", "Plan agreed with SALT and the prescriber (formulation or stopping)"], ["crush-MR", "Crush the modified-release tablet"], ["thin-liquid", "Thin oral liquid, without assessment"]]} />
            <Select label="Consent and capacity" value={d.consent} onChange={(v) => set("consent", v)} options={[["consensual-documented", "Capacity assessed; agreed plan recorded"], ["covert", "Mix into food without telling her"]]} />
          </>}
          {needsException && <div className="mt-5 rounded-xl border bg-card p-3" data-exception>
            <h4 className="font-bold">Why depart from the usual formulary choice?</h4>
            <p className="mt-1 text-xs text-muted-foreground">Your choice: {d.drug === "none" ? "no new medicine" : d.drug}. A reasoned exception earns full credit.</p>
            <Select label="Reason" value={exc.reason} onChange={(v) => setExc({ reason: v })} options={exceptionReasons} />
            <label className="mt-3 block text-sm font-semibold">Explain briefly<Textarea aria-label="Exception explanation" className="mt-1 font-normal" rows={2} value={exc.justification} onChange={(e) => setExc({ justification: e.target.value })} /></label>
            {([["riskBenefit", "Risks and benefits weighed for this patient"], ["discussion", "Discussed and agreed with the patient"], ["monitoring", "Monitoring arranged for the alternative"], ["documentation", "Reason recorded in the notes"], ["availability", "Availability confirmed with the pharmacy"]] as const).map(([k, label]) =>
              <label key={k} className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(exc[k])} onChange={(e) => setExc({ [k]: e.target.checked ? label : "" })} />{label}</label>)}
          </div>}
        </div>}

        {step === 2 && <div>
          <h3 className="text-lg font-bold">{catalogue ? "Monitoring and follow-up" : "3. Monitoring and follow-up"}</h3>
          {catalogue ? <div data-follow-ups>
            <p className="mt-1 text-sm text-muted-foreground">Give each action its own timing, owner and method.</p>
            <ul className="mt-3 space-y-3">{followUps.map((f, n) => <li key={n} className="rounded-xl border bg-card p-3" data-follow-up={followUpComplete(f) ? "complete" : "incomplete"}>
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-bold text-navy">Action {n + 1}</p>{followUps.length > 1 && <Button type="button" size="sm" variant="ghost" aria-label={`Remove action ${n + 1}`} onClick={() => setFollowUps(followUps.filter((_, k) => k !== n))}><Trash2 aria-hidden />Remove</Button>}</div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><label className="block text-xs font-semibold text-muted-foreground">What<select aria-label={`What for action ${n + 1}`} className={fieldClass} value={f.what} onChange={(e) => setFollowUps(followUps.map((x, k) => (k === n ? { ...x, what: e.target.value } : x)))}><option value="">Select</option>{followUpWhat.map((o) => <option key={o} value={o}>{o}</option>)}</select></label><label className="block text-xs font-semibold text-muted-foreground">When<select aria-label={`When for action ${n + 1}`} className={fieldClass} value={f.when} onChange={(e) => setFollowUps(followUps.map((x, k) => (k === n ? { ...x, when: e.target.value } : x)))}><option value="">Select</option>{followUpWhen.map(([l]) => l).map((o) => <option key={o} value={o}>{o}</option>)}</select></label><label className="block text-xs font-semibold text-muted-foreground">Who<select aria-label={`Who for action ${n + 1}`} className={fieldClass} value={f.who} onChange={(e) => setFollowUps(followUps.map((x, k) => (k === n ? { ...x, who: e.target.value } : x)))}><option value="">Select</option>{followUpWho.map((o) => <option key={o} value={o}>{o}</option>)}</select></label><label className="block text-xs font-semibold text-muted-foreground">How<select aria-label={`How for action ${n + 1}`} className={fieldClass} value={f.how} onChange={(e) => setFollowUps(followUps.map((x, k) => (k === n ? { ...x, how: e.target.value } : x)))}><option value="">Select</option>{followUpHow.map((o) => <option key={o} value={o}>{o}</option>)}</select></label></div>
            </li>)}</ul>
            <Button type="button" className="mt-3" variant="outline" onClick={() => setFollowUps([...followUps, emptyFollowUp()])}><Plus aria-hidden />Add follow-up</Button>
          </div> : <>
          <Select label="First review" value={d.monitorDays ? String(d.monitorDays) : ""} onChange={(v) => set("monitorDays", Number(v))} options={reviewDays.map(([n, l]) => [String(n), l] as [string, string])} />
          <Chips legend="What will you check at review?" options={monitorOptions} value={d.monitoring} onChange={(v) => set("monitoring", v)} />
          <Select label="Who follows up?" value={d.followup} onChange={(v) => set("followup", v)} options={owners} />
          </>}
          <Select label="BP target" value={d.target} onChange={(v) => set("target", v)} options={targetOptions(c.id)} />
          <Select label={catalogue ? "Referral decision" : "Referral"} value={d.referral} onChange={(v) => set("referral", v)} options={Object.entries(referralLabels).filter(([k]) => preg || k !== "urgent-obstetric")} />
          {(c.id === "pregnancy-26" || c.id === "severe-bp") && <Select label="How urgent?" value={d.urgency ?? ""} onChange={(v) => set("urgency", v)} options={[["immediate", "Immediate contact and same-day assessment"], ["within-seven-days", "Prompt assessment and review within 7 days"], ["routine", "Routine review"]]} />}
        </div>}

        {step === 3 && <div>
          <h3 className="text-lg font-bold">{catalogue ? "Counsel and record" : "4. Counsel and record"}</h3>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={d.shared} onChange={(e) => set("shared", e.target.checked)} />Shared decision: options, benefits, harms and the patient's preferences discussed</label>
          <Chips legend={catalogue ? "What I’ll say" : "What will you tell the patient?"} options={counsellingOptions(c.id)} value={d.counselling} onChange={(v) => set("counselling", v)} />
          <Chips legend="What will you record?" options={recordOptions(c.id)} value={d.documentation} onChange={(v) => set("documentation", v)} />
          {catalogue && <>
            <label className="mt-4 block text-sm font-semibold">What we agreed<Textarea aria-label="What we agreed" className="mt-1 font-normal" rows={2} value={d.agreed ?? ""} onChange={(e) => set("agreed", e.target.value)} placeholder="Record the shared plan..." /></label>
            <label className="mt-4 block text-sm font-semibold">When to seek help<Textarea aria-label="When to seek help" className="mt-1 font-normal" rows={2} value={d.seekHelp ?? ""} onChange={(e) => set("seekHelp", e.target.value)} placeholder="Note the safety-net advice..." /></label>
            {practice === "practice" ? <ResourceCards items={resources} /> : resources.length > 0 && <p className="mt-4 text-xs text-muted-foreground" data-resources-held>Resources matched to your plan appear in the debrief after you submit.</p>}
          </>}
          {!catalogue && <div className="mt-5 rounded-xl border bg-card p-3 text-sm" data-pad-summary>
            <p className="font-bold text-navy">Your plan</p>
            <p className="mt-1">{planLabels[d.plan] ?? "No action chosen"} · {rx ? (catalogue ? (productComplete(d.product) ? describeProduct(med?.name ?? d.drug, product) : `${med?.name ?? d.drug} (prescription details incomplete)`) : `${d.drug} (${d.formulation || "formulation not chosen"}, ${d.quantity || "supply not chosen"})`) : "no new medicine"}</p>
            <p>Review: {reviewDays.find(([n]) => n === d.monitorDays)?.[1] ?? "not set"} · {d.target || "no target chosen"} · {referralLabels[d.referral] ?? "no referral choice"}</p>
          </div>}
        </div>}

        {step === 4 && catalogue && <div data-care-plan-review>
          <h3 className="text-lg font-bold">Review care plan</h3>
          <p className="mt-1 text-sm text-muted-foreground">Check each part, edit anything, then submit.</p>
          <dl className="mt-3 divide-y rounded-xl border bg-card text-sm">
            {([
              ["Medicine decision", 0, `${planLabels[d.plan] ?? "No decision chosen"} · ${rx ? (productComplete(d.product) ? describeProduct(med?.name ?? d.drug, product) : `${med?.name ?? d.drug} (details incomplete)`) : "no new medicine"}${d.clinicalReason ? ` · ${d.clinicalReason}` : ""}`],
              ["Safety checks", 1, `${rows.filter((r) => r.status === "reviewed").length} of ${rows.length} reviewed${d.safetyImpact ? ` · ${d.safetyImpact}` : ""}`],
              ["Agreed actions and who follows up", 2, (d.followUps ?? []).filter(followUpComplete).map((f) => `${f.what}: ${f.when.toLowerCase()}, ${f.who}, ${f.how.toLowerCase()}`).join(" | ") || "No follow-up actions yet"],
              ["Target and referral", 2, `${d.target || "No target chosen"} · ${referralLabels[d.referral] ?? "no referral decision"}`],
              ["Counselling and record", 3, [d.counselling, d.agreed, d.seekHelp].filter(Boolean).join(" | ") || "Nothing recorded yet"],
            ] as [string, number, string][]).map(([label, at, text]) => <div key={label} className="flex items-start gap-3 p-3"><div className="min-w-0 flex-1"><dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</dt><dd className="mt-1 break-words">{text}</dd></div><Button type="button" size="sm" variant="ghost" aria-label={`Edit ${label}`} onClick={() => go(at)}><Pencil aria-hidden />Edit</Button></div>)}
          </dl>
        </div>}

        <div className="mt-5 flex flex-wrap justify-between gap-2">
          <Button variant="ghost" className="-ml-3" disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft aria-hidden />Back</Button>
          {step < screens.length - 1 ? <span className="flex flex-wrap items-center justify-end gap-2">{blockNext && <span className="text-xs text-muted-foreground" data-rx-incomplete>Choose the medicine, strength, dose, frequency, route and duration first.</span>}<Button disabled={blockNext} onClick={() => go(step + 1)}>{catalogue && step === 3 ? "Review care plan" : catalogue ? `Next: ${["Safety", "Follow-up", "Counselling"][step]}` : `Next: ${padSteps[step + 1]}`}<ArrowRight aria-hidden /></Button></span> : <Button onClick={submit}>{catalogue && rx ? "Sign and submit" : "Submit plan"}<ShieldCheck aria-hidden /></Button>}
        </div>
      </DecisionCard>
      {catalogue && mode === "prescribe" && <aside className="min-[900px]:sticky min-[900px]:top-4" aria-label="Your prescription so far"><PrescriptionPaper c={c} medicine={med?.name} product={rx ? product : undefined} prescriber={prescriberLine} caption="Updates as you choose. Not a valid prescription." /></aside>}
      </div></>}

      {last && showFeedback && !catalogue && <div ref={resultRef} tabIndex={-1} className="scroll-mt-4 space-y-4" data-pad-result>
        <PrescribingDebrief attempt={last} number={attempts.length} onRetry={() => { setShowFeedback(false); go(0); }} />
        {last.draft.product && last.draft.drug !== "none" && (() => { const q = quantityCheck(last.draft.product!); return <div className="rounded-xl border bg-card p-3 text-sm" data-rx-recorded><p className="font-bold text-navy">What you prescribed</p><p className="mt-1">{describeProduct(catalogueMedicine(last.draft.drug)?.name ?? last.draft.drug, last.draft.product!)}</p>{q && <p className={cn("mt-1 font-semibold", q.ok ? "text-success-strong" : "text-destructive")} data-quantity-check={q.ok ? "ok" : "mismatch"}>{q.ok ? "Quantity matches the dose, frequency and duration." : `Quantity does not match: this dose, frequency and duration need ${q.needed}.`}</p>}<p className="mt-1 text-xs text-muted-foreground">Strength and dose are recorded for your supervisor. They are not marked automatically yet.</p></div>; })()}
        {catalogue && practice === "assessment" && <ResourceCards items={resourcesFor(last.draft.followUps)} />}
        {onContinue ? <Button size="lg" onClick={onContinue}>Finish the case<ArrowRight aria-hidden /></Button> : <Button asChild><Link to="/passport">Continue to Skills Passport</Link></Button>}
        <details><summary className="cursor-pointer text-sm font-bold">Attempt history ({attempts.length})</summary>{attempts.map((a, i) => <p className="mt-2 text-xs" key={`${a.at}-${i}`}>{i + 1} · {a.at} · {a.result.passed ? "safe" : "not passed"} · {a.draft.plan} / {a.draft.drug} · {a.result.critical.length} critical omissions</p>)}</details>
      </div>}
      {last && showFeedback && catalogue && <div ref={resultRef} tabIndex={-1} className="scroll-mt-4" data-pad-result>
        <RxFeedback c={c} attempt={last} attempts={attempts} signedBy={state.settings.learnerName || "Signed"} prescriber={prescriberLine} resources={practice === "assessment" ? resourcesFor(last.draft.followUps) : []} onRetry={() => { setShowFeedback(false); go(0); }} onContinue={onContinue} continueLabel={continueLabel} />
      </div>}
    </section>
  );
}

const choiceHeading = { correct: "Medicine choice suits this patient", "no-drug-correct": "Right not to start a new medicine", unsafe: "Unsafe choice: do not prescribe", review: "Medicine choice needs review", incorrect: "A different choice fits this patient better" } as const;
/** "Safety checks: Safety check: allergy" reads better as "Safety check: allergy". */
const tidy = (text: string) => { const parts = text.split(": "); return parts.length > 2 ? parts.slice(1).join(": ") : text; };

/**
 * Feedback on the prescription in the same three cards as the consultation debrief: the medicine choice, what to
 * correct, and what to practise next, with the signed prescription alongside. Draft pilot (catalogue page only).
 */
function RxFeedback({ c, attempt, attempts, signedBy, prescriber, resources, onRetry, onContinue, continueLabel }: { c: PathwayCase; attempt: PrescribingAttempt; attempts: PrescribingAttempt[]; signedBy: string; prescriber: string; resources: ReturnType<typeof resourcesFor>; onRetry: () => void; onContinue?: () => void; continueLabel: string }) {
  const { choice, confirmed, passed, items } = prescribingSummary(attempt);
  const good = choice.status === "correct" || choice.status === "no-drug-correct";
  const unsafe = choice.status === "unsafe";
  const top = items.slice(0, 3), other = items.slice(3);
  const product = attempt.draft.product, prescribed = Boolean(product && attempt.draft.drug !== "none");
  const name = catalogueMedicine(attempt.draft.drug)?.name ?? attempt.draft.drug;
  const q = prescribed ? quantityCheck(product!) : undefined;
  const practise = top.find((t) => t.detail && t.detail !== t.text)?.detail;
  return (
    <div className={cn("grid items-start gap-5", prescribed && "min-[900px]:grid-cols-[minmax(0,1fr)_21rem]")} data-rx-feedback={passed ? "passed" : "corrections"}>
      <section className="space-y-4" aria-label="Prescription feedback">
        <h2 className="text-2xl font-extrabold">Prescription feedback</h2>
        <div className={cn("rounded-xl border p-4", good ? "border-success bg-success-soft" : unsafe ? "border-destructive bg-destructive-soft" : "border-warning bg-warning-soft")} data-card="medicine" data-choice={choice.status}>
          <p className={cn("flex items-center gap-2 text-xl font-extrabold", good ? "text-success-strong" : unsafe ? "text-destructive" : "text-navy")}>{good ? <CheckCircle2 className="size-6" aria-hidden /> : <ShieldCheck className="size-6" aria-hidden />}{choiceHeading[choice.status]}</p>
          <p className="mt-1">{choice.why}</p>
          {!good && <p className="mt-1"><span className="font-semibold">Recommended: </span>{choice.recommended}</p>}
        </div>
        {passed ? <div className="rounded-xl border border-success bg-success-soft p-4" data-card="checks"><p className="flex items-center gap-2 text-xl font-extrabold text-success-strong"><CheckCircle2 className="size-6" aria-hidden />All training checks passed</p><p className="mt-1">This is practice evidence, not clinical approval or a prescription to sign.</p></div>
          : top.length > 0 && <div className="rounded-xl border border-warning bg-warning-soft p-4" data-card="checks"><p className="text-xl font-extrabold text-navy">{top.length === 1 ? "One thing to correct" : `${top.length === 2 ? "Two" : "Three"} things to correct${other.length ? " first" : ""}`}</p><ul className="mt-1 list-disc space-y-1 pl-5">{top.map((t) => <li key={t.key}>{tidy(t.text)}</li>)}</ul></div>}
        {!passed && practise && <div className="rounded-xl bg-primary-soft p-4" data-card="practise"><p className="text-xl font-extrabold text-primary">Practise next</p><p className="mt-1">{practise}</p></div>}
        {prescribed && <div className="rounded-xl border bg-card p-4 text-sm" data-rx-recorded><p className="font-bold text-navy">What you prescribed</p><p className="mt-1">{describeProduct(name, product!)}</p>{q && <p className={cn("mt-1 font-semibold", q.ok ? "text-success-strong" : "text-destructive")} data-quantity-check={q.ok ? "ok" : "mismatch"}>{q.ok ? "Quantity matches the dose, frequency and duration." : `Quantity does not match: this dose, frequency and duration need ${q.needed}.`}</p>}<p className="mt-1 text-muted-foreground">Strength and dose are recorded for your supervisor. They are not marked automatically yet.</p></div>}
        {resources.length > 0 && <ResourceCards items={resources} />}
        <div className="flex flex-wrap items-center gap-2">{onContinue ? <Button size="lg" onClick={onContinue}>{continueLabel}<ArrowRight aria-hidden /></Button> : <Button asChild size="lg"><Link to="/passport">Continue to Skills Passport</Link></Button>}<Button size="lg" variant="outline" onClick={onRetry}>Correct and resubmit</Button></div>
        <details className="text-sm" data-rx-all-checks><summary className="cursor-pointer font-semibold text-primary">All checks and references</summary>
          {other.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{other.map((t) => <li key={t.key}>{tidy(t.text)}</li>)}</ul>}
          {!confirmed && <p className="mt-2 text-muted-foreground">The medicine choice is not confirmed, so this attempt cannot pass.</p>}
          <ul className="mt-2 space-y-1">{choice.evidence.map((e) => <li key={e.url}><a className="font-semibold text-primary underline" href={e.url} target="_blank" rel="noreferrer">{e.title}</a></li>)}</ul>
          <p className="mt-2 text-muted-foreground">Attempt {attempts.length} of this prescription. Earlier attempts are kept for your supervisor.</p>
        </details>
      </section>
      {prescribed && <PrescriptionPaper c={c} medicine={name} product={product} signedBy={signedBy} prescriber={prescriber} caption="What you signed." className="min-[900px]:sticky min-[900px]:top-4" />}
    </div>
  );
}
