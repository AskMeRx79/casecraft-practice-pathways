import { describe, expect, it } from "vitest";
import { gems, getGem } from "@/lib/gems";

describe("Quick Gems", () => {
  it("keeps the hypertension gem with its eight boxes", () => {
    const htn = getGem("hypertension-assessment");
    expect(htn).toBeDefined();
    expect(htn!.boxes).toHaveLength(8);
    expect(htn!.boxes.map((b) => b.title)).toEqual(["Ask", "Measure", "Classify", "Same-day specialist referral", "Check for organ damage", "When to treat", "First step (without contraindications)", "Targets"]);
  });

  it("includes a type 2 diabetes review gem in the same one-page format", () => {
    const t2dm = getGem("type-2-diabetes-review");
    expect(t2dm).toBeDefined();
    expect(t2dm!.boxes).toHaveLength(8);
    expect(t2dm!.boxes.some((b) => b.alert)).toBe(true);
  });

  it("carries the key type 2 diabetes review facts", () => {
    const t2dm = getGem("type-2-diabetes-review")!;
    const text = JSON.stringify(t2dm);
    expect(text).toContain("≥48 mmol/mol (6.5%)");
    expect(text).toContain("53 mmol/mol (7.0%)");
    expect(text).toContain("metformin");
    expect(text).toContain("SGLT2");
    expect(text).toContain("Retinal screening");
    expect(text).toContain("foot protection team");
    expect(text).toContain("eGFR below 30");
  });

  it("labels every gem as pending clinical review with sources and the judgement caveat", () => {
    for (const g of gems) {
      expect(g.reviewed).toContain("clinical review pending");
      expect(g.sources.length).toBeGreaterThan(0);
      for (const s of g.sources) expect(s.url).toMatch(/^https:\/\//);
    }
  });

  it("gives every box a renderable kind with its content", () => {
    for (const g of gems) for (const b of g.boxes) {
      if (b.kind === "ask") expect(b.ask?.length).toBeGreaterThan(0);
      if (b.kind === "list") expect(b.items?.length).toBeGreaterThan(0);
      if (b.kind === "stageTable") { expect(b.stages?.length).toBeGreaterThan(0); expect(b.stageCols).toHaveLength(3); }
      if (b.kind === "whoDrug") expect(b.whoDrug?.length).toBeGreaterThan(0);
      if (b.kind === "targetTable") { expect(b.targets?.length).toBeGreaterThan(0); expect(b.targetCols).toHaveLength(3); }
    }
  });
});
