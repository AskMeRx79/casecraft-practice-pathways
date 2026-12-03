import { describe, expect, it } from "vitest";
import { cite, guidelineLink, guidelines, guidelinesByCondition, GUIDELINES_RELEASE } from "@/lib/guidelines";
import { clinicVisits } from "@/lib/clinic-visits";

describe("Guideline library (draft until approved)", () => {
  it("each guideline has a NICE link, dates, and numbered recommendations in our own short words", () => {
    expect(GUIDELINES_RELEASE.status).toBe("draft");
    expect(new Set(guidelines.map((g) => g.id)).size).toBe(guidelines.length);
    for (const g of guidelines) {
      expect(g.url, g.id).toBe(`https://www.nice.org.uk/guidance/${g.id}`);
      // CKS is linked, never copied
      if (g.cks) expect(g.cks.url, g.id).toMatch(/^https:\/\/cks\.nice\.org\.uk\/topics\/[a-z0-9-]+\/$/);
      for (const d of [g.published, g.lastUpdated, g.checked]) expect(d, g.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(g.lastUpdated >= g.published, g.id).toBe(true);
      expect(g.recommendations.length, g.id).toBeGreaterThan(0);
      expect(new Set(g.recommendations.map((r) => r.id)).size, g.id).toBe(g.recommendations.length);
      for (const r of g.recommendations) { expect(r.id, g.id).toMatch(/^1(\.\d{1,2}){2}$/); expect(r.summary.split(/\s+/).length, `${g.id} ${r.id}`).toBeLessThanOrEqual(32); expect(r.year, `${g.id} ${r.id}`).toMatch(/^\d{4}/); }
    }
  });
  it("records the 2026 changes that altered our cases", () => {
    expect(cite("ng28", "1.13.1")).toBe("NICE NG28 1.13.1 · first medicines");
    expect(guidelines.find((g) => g.id === "ng28")!.recommendations.find((r) => r.id === "1.13.1")!.summary).toMatch(/modified-release metformin and an SGLT-2 inhibitor/);
    expect(guidelineLink("ng49").title).toMatch(/^Metabolic dysfunction-associated steatotic liver disease \(MASLD\)/);
    expect(guidelines.find((g) => g.id === "ng49")!.recommendations.find((r) => r.id === "1.7.2")!.summary).toMatch(/double within 3 months/);
    expect(guidelinesByCondition().map((x) => x.condition)).toEqual(expect.arrayContaining(["Hypertension", "Type 2 diabetes", "Liver disease", "Lipids and cardiovascular risk"]));
    // Lipids: atorvastatin 20 mg at a QRISK3 of 10% or more; FH is not risk-scored
    expect(cite("ng238", "1.6.7")).toBe("NICE NG238 1.6.7 · primary prevention");
    expect(guidelines.find((g) => g.id === "cg71")!.recommendations.find((r) => r.id === "1.1.12")!.summary).toMatch(/Do not use QRISK/);
  });
  it("cases link to guidelines through the library, so a title or link changes in one place", () => {
    const links = Object.values(clinicVisits).flatMap((v) => [...v.learnMore, ...(v.later?.resources ?? []), ...(v.review?.resources ?? [])]).filter((l) => l.url?.startsWith("https://www.nice.org.uk/guidance/"));
    for (const l of links) { const g = guidelines.find((x) => x.url === l.url); if (g) expect(l.title, l.url).toMatch(new RegExp(`^${g.title.replace(/[()]/g, "\\$&")}`)); }
  });
});
