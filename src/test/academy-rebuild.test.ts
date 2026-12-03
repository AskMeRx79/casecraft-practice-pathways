import { describe, expect, it } from "vitest";
import { hypertensionCases } from "@/lib/data";
import { buildAcademyCases, rebuiltDraftCases } from "@/lib/academy-cases";
import { HTN_REBUILD_RELEASE, pregnancyRelevantFor, rebuilds } from "@/lib/academy-rebuild";
import { safetyChecksFor, scenarioFor } from "@/lib/prescribing";

const words = (t: string) => t.trim().split(/\s+/).length;
const rebuilt = buildAcademyCases(true);

describe("rebuilt hypertension cases 5–22 (released)", () => {
  it("covers exactly cases 5–22 and is released: learners get the three-decision cases; the draft gate still works", () => {
    expect(HTN_REBUILD_RELEASE).toEqual({ status: "approved", on: "2026-11-29" });
    expect(Object.keys(rebuilds).sort()).toEqual(hypertensionCases.slice(4).map((c) => c.id).sort());
    for (const c of hypertensionCases.slice(4)) { expect(c.decisions, c.id).toHaveLength(3); expect(c.patient.sex, c.id).not.toBe("Adult"); }
    expect(Object.keys(rebuiltDraftCases)).toHaveLength(0);
    for (const c of buildAcademyCases(false)) expect(c.decisions, c.id).toHaveLength(1);
  });
  it("gives each case an accurate summary, a sex, and three decisions with one best answer and sourced, explanatory feedback", () => {
    for (const c of rebuilt) {
      expect(c.patient.summary, c.id).not.toMatch(/No additional known disease|ask the person about their history/);
      expect(["Female", "Male"], c.id).toContain(c.patient.sex);
      expect(c.decisions.map((d) => d.id), c.id).toEqual([`${c.id}-assess`, `${c.id}-plan`, `${c.id}-follow`]);
      for (const d of c.decisions) {
        expect(d.options.filter((o) => o.quality === "best"), `${c.id}/${d.id}`).toHaveLength(1);
        expect(d.options.length, `${c.id}/${d.id}`).toBe(3);
        for (const id of d.requires) expect(c.actions.some((a) => a.id === id), `${c.id}/${d.id} requires ${id}`).toBe(true);
        for (const o of d.options) expect(o.feedback, `${c.id}/${d.id}/${o.id}`).not.toBe(o.text);
      }
      for (const d of [c.decisions[0]!, c.decisions[2]!]) for (const o of d.options) {
        expect(o.source, `${c.id}/${d.id}/${o.id}`).toBeTruthy();
        expect(words(o.feedback), `${c.id}/${d.id}/${o.id}`).toBeLessThanOrEqual(50);
      }
    }
  });
  it("puts findings and dialogue on real requests, and drops the pregnancy question where it does not apply", () => {
    for (const c of rebuilt) {
      const r = rebuilds[c.id]!;
      for (const id of [...Object.keys(r.find), ...Object.keys(r.say)]) expect(c.actions.some((a) => a.id === id), `${c.id} has no request "${id}"`).toBe(true);
      for (const [id, [, answer]] of Object.entries(r.say)) expect(c.actions.find((a) => a.id === id)!.transcript?.[1]?.text).toBe(answer);
      const preg = c.actions.find((a) => a.id === "pregnancy");
      const plan = c.decisions[1]!;
      if (r.sex === "Male" || c.patient.age >= 55) { expect(preg, c.id).toBeUndefined(); expect(plan.requires, c.id).not.toContain("pregnancy"); expect(pregnancyRelevantFor(c.id), c.id).toBe(false); expect(safetyChecksFor(c.id)).not.toContain("pregnancy"); expect(scenarioFor(c.id)!.required).not.toContain("pregnancy"); }
      else { expect(preg, c.id).toBeDefined(); expect(preg!.label).toBe("Check pregnancy potential and relevant pathway"); expect(preg!.finding).not.toMatch(/Not applicable/); expect(safetyChecksFor(c.id)).toContain("pregnancy"); }
      expect(c.actions.find((a) => a.id === "examination")!.finding, c.id).not.toMatch(/^(Confirmed daytime ABPM|ABPM|HBPM|Valid HBPM|eGFR)/);
      expect(c.actions.every((a) => !/Please explain what that means for my options/.test(a.finding)), c.id).toBe(true);
    }
  });
  it("asks about pregnancy only for women under 55: cases 1, 10, 16, 18 and 23", () => {
    expect(hypertensionCases.filter((c) => pregnancyRelevantFor(c.id)).map((c) => c.id)).toEqual(["foundation", "pregnancy-planning", "pregnancy-26", "context-black-48", "context-diabetes-liver"]);
    expect(hypertensionCases.slice(0, 4).map((c) => c.patient.sex)).toEqual(["Female", "Male", "Female", "Female"]);
    expect(hypertensionCases.find((c) => c.id === "pregnancy-26")!.actions.find((a) => a.id === "pregnancy")!.finding).toMatch(/26 weeks pregnant/);
  });
});
