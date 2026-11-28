import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params, className }: { children: React.ReactNode; to: string; params?: Record<string, string>; className?: string }) => (
    <a className={className} href={params ? Object.entries(params).reduce((p, [k, v]) => p.replace(`$${k}`, v), to) : to}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { specialties, getSpecialty, specialtyOf, topicOpen, topicGem, topicShowsDraft, specialtyOpen, specialtyProgress, topicProgress, comingSoonGems, specialtyOfGem } from "@/lib/specialties";
import { topics, getTopic } from "@/lib/topics";
import { gems } from "@/lib/gems";
import { coreCasesFor, topicCases } from "@/lib/case-list";
import { AppProvider, loadSavedState, SEED_CLEANUP, type AppState } from "@/lib/store";
import { SpecialtyOverview, SpecialtyPage } from "@/components/Specialties";
import { CasesBreadcrumb } from "@/components/Topics";
import { Route as LibraryRoute } from "@/routes/library";
import { sectionFor } from "@/lib/sections";

const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
const LibraryPage = (LibraryRoute as unknown as { options: { component: () => React.ReactElement } }).options.component;
const cardio = getSpecialty("cardiovascular")!;
const empty = { cases: {}, prescribingAttempts: [], prescriptionDrafts: {} } as unknown as Pick<AppState, "cases" | "prescribingAttempts" | "prescriptionDrafts">;
beforeEach(() => { h.saved = undefined; });

describe("specialty registry", () => {
  it("places every registered topic under exactly one specialty", () => {
    expect(specialties.map((s) => s.id)).toEqual(["cardiovascular", "endocrinology", "renal"]);
    for (const t of topics) expect(specialties.filter((s) => s.topics.some((x) => x.topic === t.id))).toHaveLength(1);
    expect(specialtyOf("hypertension").id).toBe("cardiovascular");
    expect(specialtyOf("lipids").id).toBe("cardiovascular");
    expect(cardio.topics.map((t) => t.name)).toEqual(["Hypertension", "Lipids", "Heart failure"]);
    for (const s of specialties) for (const t of s.topics) if (t.gemId) expect(gems.some((g) => g.id === t.gemId), t.gemId).toBe(true);
  });

  it("derives lessons, counts and progress from the case data", () => {
    const htn = topicProgress("hypertension", empty, "learner");
    expect(htn.lessons).toBe(topicCases.hypertension.length);
    expect(htn.core).toBe(coreCasesFor("hypertension").length);
    expect(htn.done).toBe(0);
    expect(htn.upNext).toMatchObject({ number: 1, case: { id: coreCasesFor("hypertension")[0]!.id } });
    const first = coreCasesFor("hypertension")[0]!;
    const best = Object.fromEntries(first.decisions.map((d) => [d.id, d.options.find((o) => o.quality === "best")!.id]));
    const state = { ...empty, cases: { [first.id]: { revealed: [], decisions: best, decisionRecords: [], notes: "" } } } as never;
    expect(topicProgress("hypertension", state, "learner")).toMatchObject({ done: 1, upNext: { number: 2 } });
    // A learner's specialty progress covers its live topics only; educators also count the draft topic.
    expect(specialtyProgress(cardio, state, "learner")).toEqual({ topicsWithLessons: 1, done: 1, core: coreCasesFor("hypertension").length });
    expect(specialtyProgress(cardio, state, "supervisor")).toEqual({ topicsWithLessons: 2, done: 1, core: coreCasesFor("hypertension").length + coreCasesFor("lipids").length });
  });

  it("opens Lipids only in the educator view but surfaces its released Gem to learners", () => {
    const lipids = cardio.topics.find((t) => t.id === "lipids")!;
    expect(getTopic("lipids").status).toBe("draft");
    expect(topicOpen(lipids, "learner")).toBe(false);
    expect(topicGem(lipids, "learner")?.id).toBe("lipids-on-one-screen");
    expect(topicShowsDraft(lipids, "learner")).toBe(false);
    expect(topicOpen(lipids, "supervisor")).toBe(true);
    expect(topicShowsDraft(lipids, "supervisor")).toBe(true);
    expect(specialtyOpen(getSpecialty("endocrinology")!, "supervisor")).toBe(false);
    expect(specialtyOpen(getSpecialty("renal")!, "learner")).toBe(false);
    expect(comingSoonGems(getSpecialty("endocrinology")!, "learner").map((g) => g.id)).toEqual(["type-2-diabetes-review"]);
    expect(specialtyOfGem("hypertension-assessment")?.id).toBe("cardiovascular");
  });
});

describe("Cases overview and specialty page", () => {
  it("shows a learner specialty cards: Cardiovascular openable, Endocrinology and Renal coming soon", async () => {
    asRole("learner");
    const { container } = render(<AppProvider><SpecialtyOverview /></AppProvider>);
    await screen.findByRole("heading", { name: "Cardiovascular" });
    const cv = container.querySelector("[data-specialty='cardiovascular']")!;
    expect(cv.closest("a")).toHaveAttribute("href", "/practicelab/cardiovascular");
    expect(cv.textContent).toContain(`0 of ${coreCasesFor("hypertension").length} completed safely`);
    expect(cv.textContent).toContain("1 topic with lessons");
    for (const id of ["endocrinology", "renal"]) {
      const card = container.querySelector(`[data-specialty='${id}']`)!;
      expect(card.closest("a")).toBeNull();
      expect(card).toHaveAttribute("data-coming-soon");
      expect(within(card as HTMLElement).getByText("Coming soon")).toBeVisible();
    }
    const endo = container.querySelector("[data-specialty='endocrinology']") as HTMLElement;
    expect(within(endo).getByRole("link", { name: /Type 2 diabetes review/ })).toHaveAttribute("href", "/gems/type-2-diabetes-review");
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
  });

  it("shows a learner Lipids as Coming soon · Quick Gem available, linking only to the released Gem", async () => {
    asRole("learner");
    const { container } = render(<AppProvider><SpecialtyPage s={cardio} /></AppProvider>);
    await screen.findByRole("heading", { name: "Hypertension" });
    const lipids = container.querySelector("[data-topic-card='lipids']") as HTMLElement;
    expect(lipids).toHaveAttribute("data-coming-soon");
    expect(within(lipids).getByText("Coming soon")).toBeVisible();
    expect(within(lipids).getByText("Quick Gem available")).toBeVisible();
    expect(within(lipids).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/gems/lipids-on-one-screen"]);
    expect(container.querySelector('a[href^="/practicelab/lipids"]')).toBeNull();
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
    const hf = container.querySelector("[data-topic-card='heart-failure']") as HTMLElement;
    expect(hf).toHaveAttribute("data-coming-soon");
    expect(within(hf).queryAllByRole("link")).toHaveLength(0);
    const htn = container.querySelector("[data-topic-card='hypertension']") as HTMLElement;
    expect(within(htn).getByRole("link", { name: /Open Hypertension cases/ })).toHaveAttribute("href", "/practicelab/hypertension");
    expect(within(htn).getByText("Up next")).toBeVisible();
    expect(within(htn).getByRole("link", { name: /Case 1:/ }).getAttribute("href")).toMatch(/^\/practicelab\/hypertension\//);
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getByText("Cardiovascular")).toHaveAttribute("aria-current", "page");
  });

  it("opens Lipids for educators as a normal topic with the Draft badge", async () => {
    asRole("supervisor");
    const { container } = render(<AppProvider><SpecialtyPage s={cardio} /></AppProvider>);
    await screen.findByRole("heading", { name: "Hypertension" });
    const lipids = container.querySelector("[data-topic-card='lipids']") as HTMLElement;
    expect(lipids).not.toHaveAttribute("data-coming-soon");
    expect(lipids.querySelector("[data-draft-badge]")).not.toBeNull();
    expect(within(lipids).getByRole("link", { name: /Open Lipids cases/ })).toHaveAttribute("href", "/practicelab/lipids");
    expect(container.querySelector("[data-topic-card='hypertension'] [data-draft-badge]")).toBeNull();
  });

  it("groups Library Gems under their specialty", async () => {
    asRole("learner");
    render(<AppProvider><LibraryPage /></AppProvider>);
    const cv = await screen.findByRole("region", { name: "Cardiovascular" });
    expect(within(cv).getByText("Hypertension assessment")).toBeVisible();
    expect(within(cv).getByText("Lipids on one screen")).toBeVisible();
    expect(within(screen.getByRole("region", { name: "Endocrinology" })).getByText("Type 2 diabetes review")).toBeVisible();
    expect(screen.queryByText("Go deeper · Lipids")).toBeNull();
  });
});

describe("breadcrumbs", () => {
  it("keeps specialty, topic and case pages under Cases in the section map", () => {
    for (const p of ["/practicelab", "/practicelab/cardiovascular", "/practicelab/hypertension", "/practicelab/hypertension/foundation", "/practicelab/lipids", "/practicelab/lipids/x"]) expect(sectionFor(p)?.id, p).toBe("cases");
  });

  it("reads Cases › Cardiovascular › Lipids › case, linking every level but the current page", () => {
    render(<CasesBreadcrumb topic="lipids" caseTitle="High cholesterol at a health check" />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Cases", "Cardiovascular", "Lipids", "High cholesterol at a health check"]);
    expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/practicelab", "/practicelab/cardiovascular", "/practicelab/lipids"]);
    expect(within(nav).getByText("High cholesterol at a health check")).toHaveAttribute("aria-current", "page");
  });

  it("links the Hypertension crumb to its list URL", () => {
    render(<CasesBreadcrumb topic="hypertension" caseTitle="x" />);
    expect(screen.getByRole("link", { name: "Hypertension" })).toHaveAttribute("href", "/practicelab/hypertension");
  });
});
