import { describe, expect, it } from "vitest";
import { evidenceUpdates, sortedUpdates, updatesForCase, updatesForDrug, visibleUpdates } from "@/lib/evidence-updates";
import { topicCases } from "@/lib/case-list";
import { medicineCatalogue } from "@/lib/medicine-catalogue";
import { drugMonographs } from "@/lib/data";

describe("Evidence updates (weekly pull, draft until approved)", () => {
  const caseIds = new Set(Object.values(topicCases).flat().map((c) => c.id));
  const drugIds = new Set([...medicineCatalogue.map((m) => m.id), ...drugMonographs.map((d) => d.id)]);
  it("every item has a unique id, a secure source link, and our own short summary", () => {
    expect(new Set(evidenceUpdates.map((u) => u.id)).size).toBe(evidenceUpdates.length);
    for (const u of evidenceUpdates) {
      expect(u.url, u.id).toMatch(/^https:\/\/(doi\.org|www\.gov\.uk|www\.nice\.org\.uk|pubmed\.ncbi\.nlm\.nih\.gov)\//);
      expect(u.added, u.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(u.published, u.id).toMatch(/^\d{4}-\d{2}$/);
      for (const text of [u.summary, u.practice]) { expect(text.split(/\s+/).length, u.id).toBeLessThanOrEqual(50); expect(text.length, u.id).toBeGreaterThan(40); }
      if (u.kind === "Trial" || u.kind === "Meta-analysis") expect(u.pmid, u.id).toMatch(/^\d+$/);
    }
  });
  it("tags only cases and medicines that exist", () => {
    for (const u of evidenceUpdates) { for (const c of u.cases) expect(caseIds.has(c), `${u.id}: ${c}`).toBe(true); for (const d of u.drugs) expect(drugIds.has(d), `${u.id}: ${d}`).toBe(true); }
  });
  it("new items are drafts: learners see approved items only", () => {
    expect(visibleUpdates(true).length).toBe(evidenceUpdates.length);
    expect(visibleUpdates(false)).toEqual(evidenceUpdates.filter((u) => u.status === "approved"));
  });
  it("sorts newest first and finds items by case and by medicine", () => {
    const s = sortedUpdates(); for (let i = 1; i < s.length; i++) expect(s[i - 1]!.added >= s[i]!.added).toBe(true);
    expect(updatesForDrug("lercanidipine", true).map((u) => u.id)).toContain("lercanidipine-oedema-2009");
    expect(updatesForDrug("ramipril", true).map((u) => u.id)).toContain("mhra-acei-angioedema-2026");
    expect(updatesForCase("amlodipine-oedema", true).length).toBeGreaterThan(0);
  });
});
