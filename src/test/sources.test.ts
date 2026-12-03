import { describe, expect, it } from "vitest";
import { coachStages, assessmentPilots } from "@/lib/assessment-pilot";
import { clinicVisits } from "@/lib/clinic-visits";
import { buildAcademyCases } from "@/lib/academy-cases";
import { lipidCases } from "@/lib/lipid-cases";
import { lipidQuestionBank } from "@/lib/lipid-questions";
import { decisionSources, itemSources, takeAwaySources } from "@/lib/item-sources";
import { ref } from "@/lib/sources";

const urls = (r: unknown) => ([] as { url: string }[]).concat((r ?? []) as never).map((x) => x.url);

describe("Reference audit (3 Dec 2026)", () => {
  it("every audited answer, decision and take-away still exists, and every citation resolves", () => {
    for (const [k, cites] of Object.entries(itemSources)) {
      const [caseId, scope, id] = k.split("|") as [string, string, string];
      const bank = scope === "stage" ? (coachStages[caseId] ?? []).flatMap((s) => s.bank) : (clinicVisits[caseId]?.[scope as "review" | "later"]?.stage.bank ?? []);
      expect(bank.some((i) => i.id === id), k).toBe(true);
      cites.forEach((c) => expect(() => ref(c), k).not.toThrow());
    }
    const keys = new Set<string>();
    for (const [id, p] of Object.entries(assessmentPilots)) for (const d of p.decisions) for (const o of d.options) keys.add(`pilot|${id}|${d.prompt}|${o.id}`);
    for (const c of buildAcademyCases()) for (const d of c.decisions) for (const o of d.options) keys.add(`academy|${c.id}|${d.prompt}|${o.id}`);
    for (const c of lipidCases) for (const d of c.decisions) for (const o of d.options) keys.add(`lipid|${c.id}|${d.prompt}|${o.id}`);
    for (const x of lipidQuestionBank) keys.add(`lipid-question|${x.id}|${x.stem}|${x.id}`);
    for (const [id, v] of Object.entries(clinicVisits)) for (const s of ["review", "later"] as const) for (const o of v[s]?.decision.options ?? []) keys.add(`${s}|${id}|${o.id}`);
    for (const [k, cites] of Object.entries(decisionSources)) { expect(keys.has(k), k).toBe(true); cites.forEach((c) => expect(() => ref(c), k).not.toThrow()); }
    for (const [id, cites] of Object.entries(takeAwaySources)) { expect(clinicVisits[id] ?? id === "complex", id).toBeTruthy(); cites.forEach((c) => expect(() => ref(c), id).not.toThrow()); }
  });
  it("process questions cite process sources, not a condition guideline", () => {
    for (const [id, v] of Object.entries(clinicVisits)) for (const item of v.stages.flatMap((s) => s.bank).filter((i) => i.kind !== "distractor")) {
      if (/allerg/i.test(item.label)) expect(urls(item.ref), `${id} ${item.id}`).toContain("https://www.nice.org.uk/guidance/cg183");
      if (/formulary/i.test(item.label)) expect(urls(item.ref).some((u) => /rpharms|mpg1/.test(u)), `${id} ${item.id}`).toBe(true);
    }
  });
});
