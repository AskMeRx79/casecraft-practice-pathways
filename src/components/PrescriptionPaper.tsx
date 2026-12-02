import type { PathwayCase } from "@/lib/data";
import type { RxProduct } from "@/lib/medicine-catalogue";
import { cn } from "@/lib/utils";

/**
 * The prescription as a sheet of green paper, laid out like a UK prescription form so the learner sees what
 * they are signing. It is a training prop: no NHS marks, fictional details, and a watermark across it.
 */
export function PrescriptionPaper({ c, medicine, product, signedBy, prescriber, caption, className }: { c: PathwayCase; /** Name of the chosen medicine; nothing is written until one is chosen. */ medicine?: string; product?: RxProduct; /** Shown in the signature box once the plan is submitted. */ signedBy?: string; prescriber?: string; caption?: string; className?: string }) {
  const p = product;
  const item = medicine ? [medicine, p?.strength, p?.form?.toLowerCase()].filter(Boolean).join(" ") : undefined;
  const plural = p && p.units !== "One" && p.units !== "Half" ? "s" : "";
  const dose = p?.units && p.unit && p.frequency ? `${p.units} ${p.unit}${plural} ${p.frequency.toLowerCase()}` : undefined;
  const supply = p && Number(p.quantity) > 0 ? `${p.quantity} ${p.unit || "unit"}${Number(p.quantity) === 1 ? "" : "s"}${p.days ? ` (${p.days} days)` : ""}` : undefined;
  const label = "block text-[10.5px] font-bold uppercase tracking-wide text-[#4c6b47]";
  const box = "rounded-[3px] border border-[#7fae78] bg-white/45 px-2 py-1.5";
  return (
    <figure className={cn("m-0", className)} data-prescription-paper data-signed={signedBy ? "yes" : "no"}>
      <div className="relative overflow-hidden rounded-md border-[1.5px] border-[#7fae78] bg-[#e6f3e2] p-3 text-sm text-[#1d2b22] shadow-md">
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden><span className="-rotate-[24deg] whitespace-nowrap font-display text-2xl font-extrabold tracking-[0.12em] text-destructive/15">TRAINING SIMULATION</span></div>
        <p className="sr-only">Training simulation. Not a valid prescription.</p>
        <div className="grid grid-cols-[1fr_7rem] gap-2">
          <div className={box}><span className={label}>Patient</span><span className="block font-bold">{c.patient.name}</span>Age {c.patient.age} · {c.patient.sex}<span className="block text-xs">Address on record (fictional)</span></div>
          <div className={box}><span className={label}>Pharmacy stamp</span></div>
        </div>
        <div className="mt-2 grid min-h-44 grid-cols-[3.25rem_1fr] rounded-[3px] border border-[#7fae78] bg-white/45">
          <div className="border-r border-[#7fae78] p-1.5 text-[9px] font-bold uppercase leading-tight text-[#4c6b47]">Endorse&shy;ments</div>
          <div className="p-3" data-paper-item>
            {item ? <>
              <p className="text-base font-bold leading-snug">{item}</p>
              {(p?.directions || dose) && <p className="mt-1">{p?.directions || `${dose}.`}</p>}
              {p?.directions && dose && <p className="mt-0.5 text-xs text-[#4c6b47]">{dose}{p.route ? ` · ${p.route.toLowerCase()}` : ""}</p>}
              {supply && <p className="mt-1">Supply: {supply}</p>}
              <div className="mt-3 w-2/3 border-t-[1.5px] border-[#1d2b22]" aria-hidden />
            </> : <p className="italic text-[#6d876b]">Choose a medicine and it will be written here.</p>}
          </div>
        </div>
        <div className="mt-2 grid grid-cols-[1fr_6.5rem] gap-2">
          <div className={box}><span className={label}>Signature of prescriber</span>{signedBy ? <span className="block font-[cursive] text-xl italic leading-tight text-[#1b2f6b]" data-paper-signature>{signedBy}</span> : <span className="block italic text-[#6d876b]">Sign when the care plan is complete</span>}</div>
          <div className={box}><span className={label}>Date</span>{new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
        </div>
        <div className="mt-2 grid grid-cols-[6.5rem_1fr] gap-2">
          <div className={box}><span className={label}>Items on form</span><span className="font-bold">{item ? 1 : 0}</span></div>
          <div className={box}><span className={label}>Prescriber</span><span className="block font-bold">{prescriber || "Prescriber in training"}</span><span className="text-xs">Riverside Medical Practice (fictional)</span></div>
        </div>
      </div>
      {caption && <figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
