import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import routeTreeSrc from "@/routeTree.gen.ts?raw";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params, className }: { children: React.ReactNode; to: string; params?: Record<string, string>; className?: string }) => (
    <a className={className} href={params ? Object.entries(params).reduce((p, [k, v]) => p.replace(`$${k}`, v), to) : to}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { DRAFT_BADGE, partIsDraft, partVisible } from "@/lib/topics";
import { dosePractice, doseScenarios, gemDoses, getLipidDrug, intensityBands, intensityOf, LIPID_DOSES_RELEASE, lipidDosesGovernance, lipidDrugList, lipidReferences, officialVisuals, scoreDoseChoice } from "@/lib/lipid-drugs";
import { getNode, jumpTo, navNodes, walk } from "@/lib/lipid-navigator";
import { lipidRxFor } from "@/lib/lipid-prescribing";
import { sectionFor } from "@/lib/sections";
import { getGem, hasDetail, type Gem } from "@/lib/gems";
import { getSpecialty } from "@/lib/specialties";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { GemSheet } from "@/components/GemSheet";
import { SpecialtyPage } from "@/components/Specialties";
import { Academy } from "@/components/Academy";
import { TopicGate } from "@/components/Topics";
import { Route as HelpRoute } from "@/routes/practicelab.lipids.help-me-decide";
import { Route as ProfileRoute } from "@/routes/profile";

type R = { options: { component: () => React.ReactElement } };
const page = (r: unknown) => (r as R).options.component;
const HelpMeDecidePage = page(HelpRoute);
const LipidsPage = () => <TopicGate topic="lipids"><Academy topic="lipids" /></TopicGate>;
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
const open = (C: () => React.ReactElement) => render(<AppProvider><C /></AppProvider>);
const gem = getGem("lipids-on-one-screen")!;
const dosesBox = gem.boxes.find((b) => b.title === "Drugs & doses")!;
// The Lifestyle card has its own release switch (released 28 Nov 2026): see lipid-lifestyle.test.tsx.
// Every card of the Gem is now released, so learners see all of them.
const learnerBoxes = gem.boxes.length;
beforeEach(() => { h.saved = undefined; });

describe("Lipids Gem: Drugs & doses card behind a content-level release gate", () => {
  it("is a 'do' card built from the shared lipid drug data, released by the clinical lead on 28 Nov 2026", () => {
    expect(LIPID_DOSES_RELEASE).toEqual({ status: "approved", on: "2026-11-28" });
    expect(dosesBox).toMatchObject({ kind: "drugs", tone: "do", detailLabel: "Statin intensity guide" });
    expect(dosesBox.drugs!.map((d) => d.href)).toEqual(gemDoses.map((d) => getLipidDrug(d.drug).bnfUrl));
    expect(dosesBox.table!.rows).toHaveLength(intensityBands.length);
    const g = dosesBox.governance!;
    expect(g).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2026-11-28" });
    for (const k of ["source", "checked", "reviewedBy", "reviewDue"] as const) expect(g[k].length, k).toBeGreaterThan(3);
    expect(partVisible(dosesBox, "learner")).toBe(true);
    expect(partVisible(dosesBox, "supervisor")).toBe(true);
    expect(partIsDraft(dosesBox)).toBe(false);
    // The gate itself still works: draft governance hides the card from learners.
    const draftBox = { ...dosesBox, governance: lipidDosesGovernance("NICE NG238", { status: "draft" }) };
    expect(partVisible(draftBox, "learner")).toBe(false);
    expect(partIsDraft(draftBox)).toBe(true);
    // The rest of the released Gem (Lifestyle included) is unaffected.
    for (const b of gem.boxes.filter((x) => x !== dosesBox)) expect(partVisible(b, "learner"), b.title).toBe(true);
  });

  it("releases the card to learners when the switch value is approved (via the governance helper)", () => {
    const released = lipidDosesGovernance("NICE NG238", { status: "approved", on: "2027-01-15" });
    expect(released).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2027-01-15" });
    const box = { ...dosesBox, governance: released };
    expect(partVisible(box, "learner")).toBe(true);
    expect(partIsDraft(box)).toBe(false);
    const { container } = render(<GemSheet g={{ ...gem, boxes: gem.boxes.map((b) => (b === dosesBox ? box : b)) }} role="learner" />);
    expect(container.querySelectorAll("[data-gem-tone]")).toHaveLength(learnerBoxes);
    expect(screen.getByRole("heading", { name: /Drugs & doses/ })).toBeVisible();
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
  });

  it("learners see every released Gem card, including Drugs & doses, plus the references strip, with no draft badge", () => {
    const { container } = render(<GemSheet g={gem} role="learner" />);
    expect(container.querySelectorAll("[data-gem-tone]")).toHaveLength(learnerBoxes);
    expect(screen.getByRole("heading", { name: /Drugs & doses/ })).toBeVisible();
    expect(container.querySelectorAll("[data-bnf-chip]")).toHaveLength(4);
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
    const strip = screen.getByRole("region", { name: "Official visuals & references" });
    for (const r of officialVisuals) {
      const a = strip.querySelector(`[data-ref='${r.id}']`)!;
      expect(a).toHaveAttribute("href", r.url);
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noreferrer");
    }
    expect(officialVisuals.map((r) => r.id)).toEqual(["nhse-summary", "statin-intolerance", "lipid-optimisation", "ng238", "bnf"]);
    // GemSheet defaults to the learner view.
    const d = render(<GemSheet g={gem} />);
    expect(d.container.querySelectorAll("[data-bnf-chip]")).toHaveLength(4);
  });

  it("educators see the released Drugs & doses card without a draft badge, BNF chips and a collapsed intensity guide", () => {
    const { container } = render(<GemSheet g={gem} role="supervisor" />);
    expect(container.querySelectorAll("[data-gem-tone]")).toHaveLength(gem.boxes.length);
    const card = screen.getByRole("heading", { name: /Drugs & doses/ }).closest("[data-gem-tone]") as HTMLElement;
    expect(card).toHaveAttribute("data-gem-tone", "do");
    expect(within(card).queryByText(DRAFT_BADGE)).toBeNull();
    // Every card, including Lifestyle, is released: no draft badge anywhere on the sheet.
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
    expect([...card.querySelectorAll("[data-bnf-chip]")].map((a) => a.textContent)).toEqual(["Atorvastatin 20 mgBNF", "Atorvastatin 80 mgBNF", "Ezetimibe 10 mgBNF", "Bempedoic acid 180 mg + ezetimibe 10 mgBNF"]);
    for (const a of card.querySelectorAll("[data-bnf-chip]")) { expect(a.getAttribute("href")).toMatch(/^https:\/\/bnf\.nice\.org\.uk\/drugs\//); expect(a).toHaveAttribute("target", "_blank"); }
    const toggle = within(card).getByRole("button", { name: "Statin intensity guide" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).not.toBeVisible();
    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("Hide statin intensity guide");
    const table = within(card).getByRole("table", { name: "Statin intensity guide" });
    expect(table).toBeVisible();
    expect(table.textContent).toMatch(/Simvastatin 80 mg \(not recommended\)/);
    expect(screen.getByRole("navigation", { name: "Steps on this sheet" }).textContent).toContain("Drugs & doses");
    expect(screen.getAllByRole("button", { expanded: true })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Expand all" }));
    expect(screen.getAllByRole("button", { expanded: true }).length).toBe(gem.boxes.filter(hasDetail).length);
  });
});

describe("Help me decide (Lipids pathway navigator)", () => {
  const card = (c: HTMLElement) => c.querySelector("[data-topic-card='lipids']") as HTMLElement;

  it("learners: Lipids card stays 'Coming soon · Quick Gem available' with no Help me decide; the page is not available", async () => {
    asRole("learner");
    const s = open(() => <SpecialtyPage s={getSpecialty("cardiovascular")!} />);
    await screen.findByRole("list", { name: "Cardiovascular topics" });
    const lipids = card(s.container);
    expect(lipids).toHaveAttribute("data-coming-soon");
    expect(lipids.textContent).toMatch(/Coming soon.*Quick Gem available/);
    expect(lipids.textContent).not.toMatch(/Help me decide/);
    // The only Help me decide learners see is Hypertension's (released 28 Nov 2026).
    expect(screen.getAllByRole("link", { name: "Help me decide" }).map((a) => a.getAttribute("href"))).toEqual(["/practicelab/hypertension/help-me-decide"]);
    s.unmount();
    const p = open(HelpMeDecidePage);
    expect(await screen.findByRole("heading", { name: "This topic is not available yet" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Switch to the educator view in Profile" })).toHaveAttribute("href", expect.stringContaining("/profile"));
    expect(p.container.textContent).not.toMatch(/statin|Help me decide/i);
  });

  it("educators: Help me decide on the Lipids topic card and the Lipids page header, at a stable URL", async () => {
    asRole("supervisor");
    const s = open(() => <SpecialtyPage s={getSpecialty("cardiovascular")!} />);
    await screen.findByRole("list", { name: "Cardiovascular topics" });
    expect(within(card(s.container)).getByRole("link", { name: "Help me decide" })).toHaveAttribute("href", "/practicelab/lipids/help-me-decide");
    // Hypertension's (released) navigator also shows in the educator view: one button per topic with a navigator.
    expect(screen.getAllByRole("link", { name: "Help me decide" }).map((a) => a.getAttribute("href"))).toEqual(["/practicelab/hypertension/help-me-decide", "/practicelab/lipids/help-me-decide"]);
    s.unmount();
    open(LipidsPage);
    const header = (await screen.findByRole("heading", { name: "Lipids Prescribing Academy" })).closest("header")!;
    expect(within(header).getByRole("link", { name: "Help me decide" })).toHaveAttribute("href", "/practicelab/lipids/help-me-decide");
    expect(routeTreeSrc).toContain("'/practicelab/lipids/help-me-decide'");
  });

  it("educators see the navigator with the draft badge and the Lipids breadcrumb", async () => {
    asRole("supervisor");
    open(HelpMeDecidePage);
    expect(await screen.findByRole("heading", { level: 1, name: "Help me decide" })).toBeVisible();
    expect(screen.getByText(DRAFT_BADGE)).toBeVisible();
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getByRole("link", { name: "Lipids" })).toHaveAttribute("href", "/practicelab/lipids");
  });

  it("renders one question at a time and reaches a recommendation with a BNF chip", async () => {
    asRole("supervisor");
    open(HelpMeDecidePage);
    expect(await screen.findByRole("heading", { name: "Established cardiovascular disease?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    fireEvent.click(screen.getByRole("button", { name: "None of these" }));
    expect(screen.getByRole("heading", { level: 2, name: /atorvastatin 80 mg/i })).toBeVisible();
    expect(screen.getByRole("link", { name: /Atorvastatin 80 mg: BNF page/ })).toHaveAttribute("href", "https://bnf.nice.org.uk/drugs/atorvastatin/");
    const why = screen.getByRole("button", { name: "Why & exceptions" });
    expect(why).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(why);
    expect(why).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Choose statin & dose/ })).toHaveAttribute("aria-current", "step");
    fireEvent.click(screen.getByRole("button", { name: /Back/ }));
    expect(screen.getByRole("heading", { name: "Anything that changes the starting dose?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Start again/ }));
    expect(screen.getByRole("heading", { name: "Established cardiovascular disease?" })).toBeVisible();
  });
});

describe("shared lipid drug data", () => {
  it("gives every drug a BNF link, source, checked date and released governance", () => {
    for (const d of lipidDrugList) {
      expect(d.bnfUrl, d.id).toMatch(/^https:\/\/bnf\.nice\.org\.uk\/drugs\/[a-z-]+\/$/);
      expect(d.source.length, d.id).toBeGreaterThan(3);
      expect(d.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d.governance.status).toBe("approved");
      expect(d.strengths.length).toBeGreaterThan(0);
      expect(d.interactions.length).toBeGreaterThan(0);
    }
  });

  it("states units with doses and defers interaction wording to the BNF/SPC", () => {
    for (const b of intensityBands) expect(b.reduction).toMatch(/%/);
    for (const d of lipidDrugList) for (const i of d.interactions) expect(i).toMatch(/BNF\/SPC/);
  });

  it("encodes the NG238 intensity bands", () => {
    expect(intensityOf("atorvastatin", 20)).toBe("high");
    expect(intensityOf("atorvastatin", 80)).toBe("high");
    expect(intensityOf("atorvastatin", 10)).toBe("medium");
    expect(intensityOf("rosuvastatin", 5)).toBe("medium");
    expect(intensityOf("rosuvastatin", 10)).toBe("high");
    expect(intensityOf("simvastatin", 40)).toBe("medium");
    expect(intensityOf("simvastatin", 10)).toBe("low");
    expect(intensityOf("pravastatin", 40)).toBe("low");
    expect(intensityOf("ezetimibe", 10)).toBeUndefined();
    const sim80 = intensityBands.find((b) => b.id === "high")!.doses.find((d) => d.drug === "simvastatin")!;
    expect(sim80.note).toMatch(/not recommended/i);
  });

  it("links every official visual over https and opens them as external references", () => {
    for (const r of [...officialVisuals, ...Object.values(lipidReferences)]) { expect(r.url).toMatch(/^https:\/\//); expect(r.verification).toMatch(/confirm/); }
    expect(officialVisuals.map((r) => r.id)).toEqual(["nhse-summary", "statin-intolerance", "lipid-optimisation", "ng238", "bnf"]);
  });
});

describe("dose chooser scoring", () => {
  it("reuses the Lipids case 2 prescribing rule for the primary prevention scenario", () => {
    const acc = lipidRxFor("lipids-starting-statin")!.accepted[0]!;
    expect(doseScenarios[0]!.answer).toEqual({ drug: acc.drug, mg: acc.mg });
  });

  it.each([
    ["primary-qrisk14", "atorvastatin", 20], ["secondary-post-mi", "atorvastatin", 80], ["ckd-egfr40", "atorvastatin", 20],
  ] as const)("marks %s correct only for %s %i mg at high intensity", (id, drug, mg) => {
    const r = scoreDoseChoice(id, { intensity: "high", drug, mg });
    expect(r).toMatchObject({ correct: true, steps: { intensity: true, drug: true, dose: true } });
    expect(r.bnfUrl).toBe(getLipidDrug(drug).bnfUrl);
    expect(scoreDoseChoice(id, { intensity: "high", drug, mg })).toEqual(r);
  });

  it("explains wrong answers deterministically", () => {
    expect(scoreDoseChoice("primary-qrisk14", { intensity: "medium", drug: "simvastatin", mg: 40 })).toMatchObject({ correct: false, steps: { intensity: false }, feedback: expect.stringMatching(/high-intensity/) });
    expect(scoreDoseChoice("secondary-post-mi", { intensity: "high", drug: "atorvastatin", mg: 20 })).toMatchObject({ correct: false, steps: { intensity: true, drug: true, dose: false }, feedback: expect.stringMatching(/too low.*80 mg/) });
    expect(scoreDoseChoice("ckd-egfr40", { intensity: "high", drug: "atorvastatin", mg: 80 })).toMatchObject({ correct: false, feedback: expect.stringMatching(/20 mg\*\* is the starting dose/) });
    expect(scoreDoseChoice("secondary-post-mi", { intensity: "high", drug: "rosuvastatin", mg: 20 })).toMatchObject({ correct: false, steps: { drug: false }, feedback: expect.stringMatching(/atorvastatin/) });
    expect(scoreDoseChoice("secondary-post-mi", { intensity: "high", drug: "simvastatin", mg: 80 }).feedback).toMatch(/not recommended/);
    expect(() => scoreDoseChoice("nope", {})).toThrow();
  });

});

describe("pathway navigator logic", () => {
  it.each([
    [["yes", "none"], "r-secondary", "atorvastatin", 80],
    [["yes", "ckd"], "r-ckd", "atorvastatin", 20],
    [["yes", "lower"], "r-secondary-lower", "atorvastatin", 20],
    [["no", "ge10"], "r-primary", "atorvastatin", 20],
    [["no", "lt10"], "r-lifestyle", undefined, undefined],
    [["no", "invalid", "t1dm"], "r-t1dm", "atorvastatin", 20],
    [["no", "invalid", "ckd"], "r-ckd", "atorvastatin", 20],
    [["no", "invalid", "fh"], "r-fh", "atorvastatin", 80],
    [["no", "invalid", "age85"], "r-age85", "atorvastatin", 20],
  ] as const)("answers %j end at %s", (answers, end, drug, mg) => {
    const path = walk([...answers]);
    const n = getNode(path[path.length - 1]!)!;
    expect(n.id).toBe(end);
    expect(n.kind).toBe("recommendation");
    if (n.kind === "recommendation") expect(n.dose ? [n.dose.drug, n.dose.mg] : [undefined, undefined]).toEqual([drug, mg]);
  });

  it.each([
    [["gt40"], "r-on-target"], [["le40", "no"], "r-adherence"], [["le40", "muscle"], "r-intolerance"], [["le40", "yes", "no"], "r-titrate"], [["le40", "yes", "yes"], "r-ezetimibe"],
  ] as const)("3-month review %j ends at %s", (answers, end) => {
    expect(walk([...answers], "q-check").at(-1)).toBe(end);
  });

  it("has no dangling links and every recommendation cites a source", () => {
    for (const n of navNodes) {
      if (n.kind === "question") for (const a of n.answers) expect(getNode(a.next), `${n.id} → ${a.next}`).toBeDefined();
      else { expect(n.sources.length).toBeGreaterThan(0); if (n.next) expect(getNode(n.next.to)).toBeDefined(); }
    }
  });

  it("jumps back to visited stages and only to entry questions otherwise", () => {
    const h = walk(["yes", "none"]);
    expect(jumpTo(h, "assess")).toEqual(["q-cvd"]);
    expect(jumpTo(h, "prevention")).toEqual(["q-cvd", "q-secondary"]);
    expect(jumpTo(["q-cvd"], "dose")).toBeUndefined();
    expect(jumpTo(["q-cvd"], "check")).toEqual(["q-check"]);
  });
});

describe("Lipids dose practice", () => {
  it("carries governance and follows the same release switch as the dose content", () => {
    expect(dosePractice.governance).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2026-11-28" });
    for (const k of ["source", "checked", "reviewedBy", "reviewDue"] as const) expect(dosePractice.governance[k].length).toBeGreaterThan(3);
    for (const d of lipidDrugList) expect(d.governance.status).toBe(LIPID_DOSES_RELEASE.status);
    for (const r of officialVisuals) expect(r.governance).toMatchObject({ status: "approved", reviewDue: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });

  it("lives only on the Lipids topic page, educator view, with the draft badge", async () => {
    asRole("learner");
    const l = open(LipidsPage);
    expect(await screen.findByRole("heading", { name: "This topic is not available yet" })).toBeVisible();
    expect(l.container.querySelector("[data-dose-practice]")).toBeNull();
    l.unmount();
    asRole("supervisor");
    const htn = open(() => <Academy />);
    await screen.findByRole("heading", { name: "Hypertension Prescribing Academy" });
    expect(htn.container.querySelector("[data-dose-practice]")).toBeNull();
    expect(htn.container.textContent).not.toMatch(/Dose practice/);
    htn.unmount();
    const e = open(LipidsPage);
    const section = await screen.findByRole("region", { name: /Dose practice · 3 scenarios/ });
    expect(within(section).getByText(DRAFT_BADGE)).toBeVisible();
    expect(screen.getByRole("link", { name: "Dose practice" })).toHaveAttribute("href", "#dose-practice");
    // Below the case lists, so cases stay first.
    const core = screen.getByRole("heading", { name: /Core pathway/ });
    expect(core.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(e.container.querySelector("#dose-practice")).toBe(section);
  });

  it("lets a learner complete a scenario, see feedback and retry", async () => {
    asRole("supervisor");
    open(LipidsPage);
    const section = await screen.findByRole("region", { name: /Dose practice/ });
    fireEvent.click(within(section).getByRole("button", { name: "Statin intensity guide" }));
    fireEvent.click(screen.getByRole("button", { name: /Atorvastatin 20–80 mg/ }));
    const detail = screen.getByRole("region", { name: "Atorvastatin" });
    expect(within(detail).getByRole("link", { name: /See atorvastatin in BNF/ })).toHaveAttribute("href", "https://bnf.nice.org.uk/drugs/atorvastatin/");
    fireEvent.click(screen.getByRole("button", { name: /High intensity/ }));
    fireEvent.click(screen.getByRole("button", { name: "Atorvastatin" }));
    fireEvent.click(screen.getByRole("button", { name: "80 mg" }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(document.querySelector("[data-feedback]")).toHaveAttribute("data-feedback", "incorrect");
    fireEvent.click(screen.getByRole("button", { name: "20 mg" }));
    expect(screen.getByRole("button", { name: "20 mg" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(document.querySelector("[data-feedback]")).toHaveAttribute("data-feedback", "correct");
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(document.querySelector("[data-feedback]")).toBeNull();
  });
});

describe("design pilots removed", () => {
  it("has no /pilots routes, section entry or Profile link", async () => {
    expect(Object.keys(import.meta.glob("../routes/*.tsx")).filter((k) => k.includes("pilots"))).toEqual([]);
    expect(routeTreeSrc).not.toMatch(/pilots/);
    expect(sectionFor("/pilots")).toBeUndefined();
    expect(sectionFor("/pilots/gem-plus")).toBeUndefined();
    asRole("supervisor");
    const p = open(page(ProfileRoute));
    await screen.findByText("Educator & demo settings");
    expect(p.container.querySelector("[data-design-pilots]")).toBeNull();
    expect(p.container.textContent).not.toMatch(/Design pilot/);
  });
});
