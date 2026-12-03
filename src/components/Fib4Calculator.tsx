import { useState } from "react";
import { cn } from "@/lib/utils";

/** FIB-4 = (age × AST) ÷ (platelets × √ALT). Returns undefined until every value is a positive number. */
export function fib4(age: number, ast: number, alt: number, platelets: number) {
  if (![age, ast, alt, platelets].every((x) => Number.isFinite(x) && x > 0)) return undefined;
  return (age * ast) / (platelets * Math.sqrt(alt));
}
/** Risk band with the usual UK cut-offs. From 65 the low-risk cut-off is 2.0; under 35 the score is not reliable. */
export function fib4Band(score: number, age: number): { band: "low" | "indeterminate" | "high" | "not-valid"; text: string } {
  if (age < 35) return { band: "not-valid", text: "Not reliable under 35: seek specialist advice." };
  const low = age >= 65 ? 2.0 : 1.3;
  if (score < low) return { band: "low", text: `Below ${low.toFixed(1)}: low risk of advanced fibrosis. Manage in primary care and repeat in about three years.` };
  if (score > 3.25) return { band: "high", text: "Above 3.25: high risk of advanced fibrosis. Refer to a liver specialist." };
  return { band: "indeterminate", text: `Between ${low.toFixed(1)} and 3.25: indeterminate. Request an ELF test, or follow your local pathway.` };
}

/** A small calculator the learner can use in the case and take into practice. Teaching tool, not a validated device. */
export function Fib4Calculator({ initial }: { initial?: { age?: number; ast?: number; alt?: number; platelets?: number } }) {
  const [v, setV] = useState({ age: String(initial?.age ?? ""), ast: String(initial?.ast ?? ""), alt: String(initial?.alt ?? ""), platelets: String(initial?.platelets ?? "") });
  const n = (x: string) => Number(x.replace(",", "."));
  const score = fib4(n(v.age), n(v.ast), n(v.alt), n(v.platelets));
  const band = score === undefined ? undefined : fib4Band(score, n(v.age));
  const fields: [keyof typeof v, string, string][] = [["age", "Age", "years"], ["ast", "AST", "U/L"], ["alt", "ALT", "U/L"], ["platelets", "Platelets", "×10⁹/L"]];
  return (
    <div className="rounded-xl border bg-card p-4" data-fib4>
      <p className="text-lg font-bold text-navy">FIB-4 calculator</p>
      <p className="text-sm text-muted-foreground">FIB-4 = (age × AST) ÷ (platelets × √ALT). Enter the values from the report.</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{fields.map(([k, label, unit]) => <label key={k} className="block text-sm font-semibold">{label} <span className="font-normal text-muted-foreground">({unit})</span><input inputMode="decimal" aria-label={label} className="mt-1 w-full rounded-lg border bg-card px-3 py-2 font-normal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></label>)}</div>
      {score !== undefined && band && <p className={cn("mt-3 rounded-lg p-3", band.band === "low" ? "bg-success-soft" : band.band === "high" ? "bg-destructive-soft" : "bg-warning-soft")} aria-live="polite" data-fib4-result={band.band}><span className="block text-xl font-extrabold text-navy" data-fib4-score>FIB-4 {score.toFixed(2)}</span>{band.text}</p>}
      <p className="mt-2 text-xs text-muted-foreground">Teaching tool. Cut-offs vary between local pathways; check yours.</p>
    </div>
  );
}
