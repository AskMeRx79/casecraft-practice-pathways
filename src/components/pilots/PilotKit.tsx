import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown, ExternalLink, FlaskConical, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { DESIGN_PILOT, pilotsVisible } from "@/lib/pilots";
import { doseLabel, getLipidDrug, intensityBands, intensitySource, mgRange, type Intensity, type LipidDrugId, type PilotReference } from "@/lib/lipid-drugs";
import { cn } from "@/lib/utils";
import { GlossCard, type GlossColor } from "../GlossCard";
import { Emphasis } from "../Emphasis";
import { DraftBadge, NotAvailable } from "../Topics";
import { Chip } from "../kit";
import { Button } from "../ui/button";

// Shared building blocks for the educator-only lipid UX pilots. Everything reuses the existing
// tokens, gloss surfaces, chips, draft badge and **bold** emphasis renderer.

export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
/** ≥44px touch target, rounded chip look. */
export const chipBtn = cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm font-semibold text-navy hover:border-primary", focusRing);
export const chipBtnOn = "border-primary bg-primary text-primary-foreground hover:border-primary";

/** Waits for saved state and hydration (the role decides visibility), then shows pilots to educators only. */
export function PilotGate({ children }: { children: ReactNode }) {
  const { state, ready } = useApp();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  if (!ready || !hydrated) return <p className="py-8 text-muted-foreground">Loading…</p>;
  if (!pilotsVisible(state.role)) return <NotAvailable />;
  return <>{children}</>;
}

export function PilotChip() {
  return <span data-pilot-chip className="inline-flex items-center gap-1 rounded-full bg-reflection-soft px-2.5 py-0.5 text-xs font-semibold text-navy ring-1 ring-reflection/30"><FlaskConical className="size-3" aria-hidden />{DESIGN_PILOT}</span>;
}

export const PilotBadges = ({ className }: { className?: string }) => <div className={cn("flex flex-wrap items-center gap-1.5", className)}><DraftBadge /><PilotChip /></div>;

export function BackToPilots() {
  return <Button asChild variant="ghost" className="min-h-11"><Link to="/pilots"><ArrowLeft /> Design pilots</Link></Button>;
}

/** Page frame: back link, navy header like the Gem sheet, draft + pilot badges. */
export function PilotFrame({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-3"><BackToPilots /></div>
      <header className="mb-4 rounded-2xl bg-navy p-5 text-navy-foreground">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">{eyebrow}</p>
        <h1 className="text-2xl font-extrabold text-navy-foreground sm:text-3xl">{title}</h1>
        <p className="text-sm opacity-90">{intro}</p>
        <PilotBadges className="mt-2" />
      </header>
      {children}
      <p className="mt-6 text-xs text-muted-foreground">Educator design pilot for comparison only. Educational support, not a substitute for clinical judgement; check the BNF/SPC before prescribing. Fictional patients only.</p>
    </div>
  );
}

export function ExtLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn("inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline-offset-2 hover:underline", focusRing, className)}>
      {children}<ExternalLink className="size-3.5 shrink-0" aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** A drug + dose chip that opens the BNF page. */
export function BnfChip({ drug, mg, label }: { drug: LipidDrugId; mg?: number; label?: string }) {
  const d = getLipidDrug(drug);
  const text = label ?? (mg !== undefined ? doseLabel(drug, mg) : d.name);
  return (
    <a href={d.bnfUrl} target="_blank" rel="noreferrer" data-bnf-chip={drug} aria-label={`${text}: BNF page (opens in a new tab)`}
      className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-sm font-bold text-success-strong ring-1 ring-success/30 hover:ring-success", focusRing)}>
      {text}<span className="text-xs font-semibold opacity-80">BNF</span><ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

const bandColor: Record<Intensity, GlossColor> = { low: "blue", medium: "gold", high: "emerald" };
const bandDot: Record<Intensity, string> = { low: "bg-primary", medium: "bg-warning", high: "bg-success" };
export const bandGloss = (i: Intensity) => bandColor[i];
export const BandDot = ({ i }: { i: Intensity }) => <span className={cn("size-2.5 shrink-0 rounded-full", bandDot[i])} aria-hidden />;

/** Three intensity cards; each drug row is a tap-for-detail button. */
export function IntensityGuide({ selected, onSelect }: { selected?: LipidDrugId; onSelect: (d: LipidDrugId) => void }) {
  return (
    <div>
      <div className="grid gap-3 md:grid-cols-3">
        {intensityBands.map((b) => (
          <GlossCard key={b.id} color={bandColor[b.id]} data-band={b.id} aria-labelledby={`band-${b.id}`} className="p-4">
            <h3 id={`band-${b.id}`} className="flex items-center gap-2 text-base font-extrabold text-navy"><BandDot i={b.id} />{b.label}</h3>
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{b.reduction}</p>
            <ul className="space-y-1.5">
              {b.doses.map((d) => (
                <li key={`${d.drug}-${d.mg.join()}`} className="flex flex-wrap items-center gap-1.5">
                  <button type="button" data-drug-chip={d.drug} aria-expanded={selected === d.drug} aria-controls="drug-detail" onClick={() => onSelect(d.drug)}
                    className={cn(chipBtn, selected === d.drug && chipBtnOn)}>
                    {getLipidDrug(d.drug).name} <span className="font-extrabold">{mgRange(d.mg)}</span>
                  </button>
                  {d.note && <Chip tone="alert">{d.note}</Chip>}
                </li>
              ))}
            </ul>
          </GlossCard>
        ))}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground">Summarised from <ExtLink href={intensitySource.url}>{intensitySource.label}</ExtLink> · checked {intensitySource.checked} · tap a drug for detail</p>
    </div>
  );
}

/** Compact table form of the intensity guide (Gem plus). */
export function IntensityTable() {
  return (
    <table className="w-full text-sm" aria-label="Statin intensity guide">
      <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-2">Intensity</th><th className="py-1 pr-2">LDL-C fall</th><th className="py-1">Statin and dose</th></tr></thead>
      <tbody>{intensityBands.map((b) => (
        <tr key={b.id} className="border-t align-top">
          <td className="py-1.5 pr-2 font-semibold text-navy"><span className="inline-flex items-center gap-1.5"><BandDot i={b.id} />{b.label.replace(" intensity", "")}</span></td>
          <td className="py-1.5 pr-2">{b.reduction.replace(" LDL-C reduction", "")}</td>
          <td className="py-1.5">{b.doses.map((d) => `${getLipidDrug(d.drug).name} ${mgRange(d.mg)}${d.note ? " (not recommended)" : ""}`).join("; ")}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

/** The small detail panel for one drug: starting doses, interaction flags, renal note, monitoring. */
export function DrugDetail({ drug, onClose }: { drug: LipidDrugId; onClose: () => void }) {
  const d = getLipidDrug(drug);
  // Move focus to the panel when it opens or changes drug, so keyboard and screen-reader users land on it.
  useEffect(() => { document.getElementById("drug-detail-title")?.focus(); }, [drug]);
  const Row = ({ label, children }: { label: string; children: ReactNode }) => <div><p className="text-xs font-bold uppercase text-primary">{label}</p><div className="text-sm leading-snug">{children}</div></div>;
  return (
    <GlossCard id="drug-detail" role="region" aria-labelledby="drug-detail-title" color="blue" className="mt-3 p-4" data-drug-detail={drug}>
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h3 id="drug-detail-title" tabIndex={-1} className="text-lg font-extrabold text-navy">{d.name}</h3>
          <p className="text-xs text-muted-foreground">{d.drugClass} · tablets {d.strengths.map((s) => `${s} mg`).join(", ")}</p>
        </div>
        <Button variant="ghost" size="icon" className="size-11" aria-label={`Close ${d.name} detail`} onClick={onClose}><X /></Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Row label="Primary prevention"><Emphasis text={d.primary} /></Row>
        <Row label="Secondary prevention"><Emphasis text={d.secondary} /></Row>
        <Row label="Interaction flags"><ul className="list-disc space-y-0.5 pl-4">{d.interactions.map((x) => <li key={x}><Emphasis text={x} /></li>)}</ul></Row>
        <div className="space-y-3">
          <Row label="Kidneys"><Emphasis text={d.renal} /></Row>
          <Row label="Monitoring">{d.monitoring}</Row>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
        <ExtLink href={d.bnfUrl} className="text-sm">See {d.name.toLowerCase()} in BNF</ExtLink>
        <span>Source: {d.source} · checked {d.checked}</span>
      </div>
    </GlossCard>
  );
}

/** "Official visuals & references": link cards that open in a new tab. */
export function ReferenceStrip({ refs, title = "Official visuals & references" }: { refs: PilotReference[]; title?: string }) {
  return (
    <section aria-labelledby="refs-title" className="mt-4">
      <h2 id="refs-title" className="mb-2 text-base font-extrabold text-navy">{title}</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {refs.map((r) => (
          <li key={r.id}>
            <a href={r.url} target="_blank" rel="noreferrer" data-ref={r.id} className={cn("card-surface flex min-h-11 items-start gap-3 p-3 hover:border-primary", focusRing)}>
              <ExternalLink className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-navy">{r.label}</span>
                <span className="block text-xs text-muted-foreground">{r.publisher} · {r.note}</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Accessible show/hide button + region pair. */
export function Disclosure({ id, label, openLabel, children }: { id: string; label: string; openLabel?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={cn("mt-1 inline-flex min-h-11 items-center gap-1 rounded-full px-1 text-sm font-semibold text-primary hover:underline", focusRing)}>
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />{open ? (openLabel ?? "Hide") : label}
      </button>
      <div id={id} role="region" aria-label={label} style={open ? undefined : { display: "none" }} className="mt-1">{children}</div>
    </div>
  );
}
