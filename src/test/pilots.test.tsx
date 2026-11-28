import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children: React.ReactNode; to: string; className?: string }) => <a className={className} href={to}>{children}</a>,
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { DRAFT_BADGE } from "@/lib/topics";
import { pilots, pilotsVisible, DESIGN_PILOT } from "@/lib/pilots";
import { doseScenarios, getLipidDrug, intensityBands, intensityOf, lipidDrugList, lipidReferences, officialVisuals, scoreDoseChoice } from "@/lib/lipid-drugs";
import { getNode, jumpTo, navNodes, walk } from "@/lib/lipid-navigator";
import { lipidRxFor } from "@/lib/lipid-prescribing";
import { sectionFor } from "@/lib/sections";
import { getGem } from "@/lib/gems";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { Route as IndexRoute } from "@/routes/pilots.index";
import { Route as DoseRoute } from "@/routes/pilots.dose-chooser";
import { Route as NavRoute } from "@/routes/pilots.pathway-navigator";
import { Route as GemPlusRoute } from "@/routes/pilots.gem-plus";
import { Route as ProfileRoute } from "@/routes/profile";

type R = { options: { component: () => React.ReactElement } };
const page = (r: unknown) => (r as R).options.component;
const routes = { index: page(IndexRoute), dose: page(DoseRoute), nav: page(NavRoute), gem: page(GemPlusRoute) };
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
const open = (C: () => React.ReactElement) => render(<AppProvider><C /></AppProvider>);
beforeEach(() => { h.saved = undefined; });

describe("design pilot visibility", () => {
  it("registers three pilots under /pilots, shown only in the educator view", () => {
    expect(pilots.map((p) => p.path)).toEqual(["/pilots/dose-chooser", "/pilots/pathway-navigator", "/pilots/gem-plus"]);
    expect(pilotsVisible("learner")).toBe(false);
    expect(pilotsVisible("supervisor")).toBe(true);
    expect(pilotsVisible("advisor")).toBe(true);
    expect(sectionFor("/pilots/dose-chooser")?.id).toBe("profile");
  });

  it.each(Object.entries(routes))("learners get the not-available message on %s", async (_, C) => {
    asRole("learner");
    const { container } = open(C);
    expect(await screen.findByRole("heading", { name: "This topic is not available yet" })).toBeVisible();
    expect(container.textContent).not.toMatch(/pilot|statin/i);
  });

  it.each(Object.entries(routes))("educators see %s with the draft badge and Design pilot chip", async (_, C) => {
    asRole("supervisor");
    const { container } = open(C);
    expect((await screen.findAllByText(DRAFT_BADGE)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(DESIGN_PILOT).length).toBeGreaterThan(0);
    expect(container.querySelector("[data-pilot-chip]")).not.toBeNull();
  });

  it("lists the pilots in Profile → Educator & demo settings for educators only", async () => {
    asRole("learner");
    const l = open(page(ProfileRoute));
    await screen.findByText("Educator & demo settings");
    expect(l.container.querySelector("[data-design-pilots]")).toBeNull();
    l.unmount();
    asRole("supervisor");
    open(page(ProfileRoute));
    const box = await screen.findByRole("link", { name: "Design pilots" });
    expect(box).toHaveAttribute("href", "/pilots");
    for (const p of pilots) expect(screen.getByRole("link", { name: p.title })).toHaveAttribute("href", p.path);
  });
});

describe("shared lipid drug data", () => {
  it("gives every drug a BNF link, source, checked date and draft governance", () => {
    for (const d of lipidDrugList) {
      expect(d.bnfUrl, d.id).toMatch(/^https:\/\/bnf\.nice\.org\.uk\/drugs\/[a-z-]+\/$/);
      expect(d.source.length, d.id).toBeGreaterThan(3);
      expect(d.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(d.governance.status).toBe("draft");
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

  it("lets a learner complete a scenario, see feedback and retry", async () => {
    asRole("supervisor");
    open(routes.dose);
    fireEvent.click(await screen.findByRole("button", { name: /Atorvastatin 20–80 mg/ }));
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

  it("renders one question at a time and reaches a recommendation with a BNF chip", async () => {
    asRole("supervisor");
    open(routes.nav);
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

describe("Gem plus", () => {
  it("renders the live Lipids Gem unchanged plus Drugs & doses and official visuals", async () => {
    asRole("supervisor");
    const { container } = open(routes.gem);
    await screen.findByRole("heading", { name: "Lipids on one screen" });
    expect(container.querySelectorAll("[data-gem-tone]")).toHaveLength(getGem("lipids-on-one-screen")!.boxes.length + 1);
    const card = container.querySelector("[data-pilot-card='drugs-doses']") as HTMLElement;
    expect([...card.querySelectorAll("[data-bnf-chip]")].map((a) => a.textContent)).toEqual(["Atorvastatin 20 mgBNF", "Atorvastatin 80 mgBNF", "Ezetimibe 10 mgBNF", "Bempedoic acid 180 mg + ezetimibe 10 mgBNF"]);
    const toggle = within(card).getByRole("button", { name: "Statin intensity guide" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).not.toBeVisible();
    fireEvent.click(toggle);
    expect(within(card).getByRole("table", { name: "Statin intensity guide" })).toBeVisible();
    for (const r of officialVisuals) {
      const a = container.querySelector(`[data-ref='${r.id}']`)!;
      expect(a).toHaveAttribute("href", r.url);
      expect(a).toHaveAttribute("target", "_blank");
      expect(a).toHaveAttribute("rel", "noreferrer");
    }
  });
});
