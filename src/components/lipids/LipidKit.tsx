import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, X } from "lucide-react";
import { doseLabel, getLipidDrug, intensityBands, intensitySource, mgRange, type Intensity, type LipidDrugId } from "@/lib/lipid-drugs";
import { isDraftTopic } from "@/lib/topics";
import { cn } from "@/lib/utils";
import { GlossCard, type GlossColor } from "../GlossCard";
import { Emphasis } from "../Emphasis";
import { BnfLinkChip, ExtLink, focusRing } from "../ExternalLinks";
import { CasesBreadcrumb, DraftBadge } from "../Topics";
import { Chip } from "../kit";
import { Button } from "../ui/button";

export { ExtLink, focusRing };

// Shared building blocks for the Lipids dose practice and Help me decide (both inside the Lipids topic).
// Everything reuses the existing tokens, gloss surfaces, chips, draft badge and **bold** emphasis renderer.

/** ≥44px touch target, rounded chip look. */
export const chipBtn = cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm font-semibold text-navy hover:border-primary", focusRing);
export const chipBtnOn = "border-primary bg-primary text-primary-foreground hover:border-primary";

/** Page frame for a Lipids topic page: breadcrumb, navy header like the Gem sheet, draft badge while Lipids is draft. */
export function LipidFrame({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl">
      <CasesBreadcrumb topic="lipids" caseTitle={title} />
      <header className="mb-4 rounded-2xl bg-navy p-5 text-navy-foreground">
        <p className="text-xs font-bold uppercase tracking-wider opacity-80">{eyebrow}</p>
        <h1 className="text-2xl font-extrabold text-navy-foreground sm:text-3xl">{title}</h1>
        <p className="text-sm opacity-90">{intro}</p>
        {isDraftTopic("lipids") && <DraftBadge className="mt-2" />}
      </header>
      {children}
      <p className="mt-6 text-xs text-muted-foreground">Educational support, not a substitute for clinical judgement; check the BNF/SPC before prescribing. Fictional patients only.</p>
    </div>
  );
}

/** A drug + dose chip that opens the BNF page. */
export function BnfChip({ drug, mg, label }: { drug: LipidDrugId; mg?: number; label?: string }) {
  const d = getLipidDrug(drug);
  return <BnfLinkChip id={drug} href={d.bnfUrl} text={label ?? (mg !== undefined ? doseLabel(drug, mg) : d.name)} />;
}

const bandColor: Record<Intensity, GlossColor> = { low: "blue", medium: "gold", high: "emerald" };
const bandDot: Record<Intensity, string> = { low: "bg-primary", medium: "bg-warning", high: "bg-success" };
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
