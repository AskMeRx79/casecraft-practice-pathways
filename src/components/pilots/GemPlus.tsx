import { Pill } from "lucide-react";
import { getGem } from "@/lib/gems";
import { officialVisuals, type LipidDrugId } from "@/lib/lipid-drugs";
import { GemSheet } from "../GemSheet";
import { GlossCard } from "../GlossCard";
import { Emphasis } from "../Emphasis";
import { BackToPilots, BnfChip, Disclosure, IntensityTable, PilotBadges, ReferenceStrip } from "./PilotKit";

// Pilot 3 "Gem plus": the live Lipids Gem rendered unchanged, plus a Drugs & doses card and an
// official visuals strip underneath. The live Gem data and GemSheet are not modified.

const doses: { drug: LipidDrugId; mg: number; label?: string; when: string }[] = [
  { drug: "atorvastatin", mg: 20, when: "**Primary prevention** (QRISK3 ≥10%) and **CKD**" },
  { drug: "atorvastatin", mg: 80, when: "**Secondary prevention** (lower if interactions or side-effect risk)" },
  { drug: "ezetimibe", mg: 10, when: "**Add-on** when not at target on maximum tolerated statin (TA385)" },
  { drug: "bempedoic-acid", mg: 180, label: "Bempedoic acid 180 mg + ezetimibe 10 mg", when: "**Statin-intolerant**, as a combination tablet (TA694)" },
];

export function GemPlusPilot() {
  const g = getGem("lipids-on-one-screen")!;
  return (
    <div>
      <div className="mx-auto mb-3 flex max-w-6xl flex-wrap items-center justify-between gap-2 print:hidden">
        <BackToPilots />
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-navy">Design pilot 3 · Gem plus</span><PilotBadges /></div>
      </div>
      <GemSheet g={g} />
      <div className="mx-auto mt-3 max-w-6xl">
        <GlossCard color="emerald" data-gem-tone="do" data-pilot-card="drugs-doses" aria-labelledby="drugs-doses-title" className="p-4">
          <h2 id="drugs-doses-title" className="mb-2 flex items-center gap-2 text-base font-extrabold text-navy">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success text-success-foreground"><Pill className="size-4" aria-hidden /></span>Drugs &amp; doses
          </h2>
          <ul className="space-y-2">
            {doses.map((d) => (
              <li key={`${d.drug}-${d.mg}`} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <BnfChip drug={d.drug} mg={d.mg} {...(d.label ? { label: d.label } : {})} />
                <span className="text-sm"><Emphasis text={d.when} /></span>
              </li>
            ))}
          </ul>
          <Disclosure id="gem-plus-intensity" label="Statin intensity guide" openLabel="Hide statin intensity guide">
            <div className="border-t pt-2">
              <IntensityTable />
              <p className="mt-1 text-xs text-muted-foreground">Summarised from NICE NG238 statin intensity · checked 2026-11-28 · check doses in the BNF/SPC</p>
            </div>
          </Disclosure>
        </GlossCard>
        <ReferenceStrip refs={officialVisuals} />
      </div>
    </div>
  );
}
