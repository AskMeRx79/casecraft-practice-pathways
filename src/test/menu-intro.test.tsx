import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const saved = vi.hoisted(() => ({ value: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => saved.value, idbSet: async () => undefined }));
vi.mock("sonner", () => ({ toast: { success: () => undefined } }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params, activeOptions: _a, ...rest }: { children: React.ReactNode; to: string; params?: Record<string, string>; activeOptions?: unknown } & Record<string, unknown>) => (
    <a href={params?.["caseId"] ? to.replace("$caseId", params["caseId"]) : to} {...rest}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { sections, sectionFor, sectionPageFor } from "@/lib/sections";
import { AppProvider, loadSavedState, SEED_CLEANUP, emptyCaseProgress, type AppState } from "@/lib/store";
import { SectionNav, TopNav } from "@/components/SectionNav";
import { openAtStartCount, firstCase } from "@/components/HowItWorks";
import { coreCases } from "@/lib/case-list";
import { Route as HomeRoute } from "@/routes/index";
import { Route as ProfileRoute } from "@/routes/profile";

const OLD_TOP_LEVEL = ["/", "/practicelab", "/learn", "/advisor", "/passport", "/missions", "/library", "/monographs", "/cpd", "/profile"];

describe("section map", () => {
  it("has exactly five top-level items", () => {
    expect(sections.map((s) => s.label)).toEqual(["Home", "Cases", "Learn", "My progress", "Profile"]);
  });

  it.each([
    ["/", "home"], ["/practicelab", "cases"], ["/practicelab/hypertension/foundation", "cases"], ["/academy/challenge", "cases"], ["/assessment", "cases"],
    ["/learn", "learn"], ["/library", "learn"], ["/monographs", "learn"], ["/monographs/ramipril", "learn"], ["/advisor", "learn"],
    ["/gems/type-2-diabetes-review", "learn"], ["/academy/evidence", "learn"], ["/academy/journal-club", "learn"],
    ["/passport", "progress"], ["/cpd", "progress"], ["/missions", "progress"], ["/import", "progress"],
    ["/profile", "profile"], ["/learn/", "learn"],
  ])("maps %s to the %s section", (path, id) => {
    expect(sectionFor(path)?.id).toBe(id);
  });

  it("does not treat look-alike prefixes or unknown routes as a section", () => {
    expect(sectionFor("/learning-zone")).toBeUndefined();
    expect(sectionFor("")).toBeUndefined();
  });

  it("keeps every old top-level destination one click away from the menu or a section sub-nav", () => {
    const reachable = new Set(sections.flatMap((s) => [s.to, ...s.pages.map((p) => p.to)]));
    for (const to of OLD_TOP_LEVEL) expect(reachable.has(to)).toBe(true);
    // and each sub-nav page highlights its own section and tab
    for (const s of sections) for (const p of s.pages) { expect(sectionFor(p.to)?.id).toBe(s.id); expect(sectionPageFor(p.to)?.to).toBe(p.to); }
  });

  it("marks the active top item and sub-tab with aria-current", () => {
    render(<><TopNav path="/monographs/ramipril" /><SectionNav path="/monographs/ramipril" /></>);
    const main = screen.getByRole("navigation", { name: "Main" });
    expect(main.querySelectorAll("a")).toHaveLength(5);
    expect(main.querySelector('[aria-current="page"]')).toHaveTextContent("Learn");
    const sub = screen.getByRole("navigation", { name: "Learn pages" });
    expect(sub.querySelectorAll("a")).toHaveLength(4);
    expect(sub.querySelector('[aria-current="page"]')).toHaveTextContent("Drug Monographs");
  });

  it("shows no sub-nav for sections with a single page", () => {
    const { container } = render(<SectionNav path="/practicelab" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("first-visit introduction", () => {
  const active = (): Partial<AppState> => ({ migrations: [SEED_CLEANUP], cases: { foundation: { ...emptyCaseProgress(), revealed: ["bp"] } } });

  it("is shown to a new learner", () => {
    expect(loadSavedState({}).settings.introDismissed).toBe(false);
    expect(loadSavedState({ migrations: [SEED_CLEANUP], cases: { foundation: emptyCaseProgress() } }).settings.introDismissed).toBe(false);
  });

  it("is not forced on an existing learner who has already started a case", () => {
    expect(loadSavedState(active()).settings.introDismissed).toBe(true);
    expect(loadSavedState({ prescribingAttempts: [{} as AppState["prescribingAttempts"][number]] }).settings.introDismissed).toBe(true);
  });

  it("keeps a saved choice either way", () => {
    expect(loadSavedState({ ...active(), settings: { introDismissed: false } as AppState["settings"] }).settings.introDismissed).toBe(false);
    expect(loadSavedState({ settings: { introDismissed: true } as AppState["settings"] }).settings.introDismissed).toBe(true);
  });

  it("derives the open case count from the unlocking rule and starts at case 1", () => {
    expect(openAtStartCount).toBe(4);
    expect(firstCase.id).toBe(coreCases[0]!.id);
  });

  it("shows on Home for a new learner and hides on Got it", async () => {
    saved.value = undefined;
    const Home = HomeRoute.options.component as React.ComponentType;
    render(<AppProvider><Home /></AppProvider>);
    expect(await screen.findByRole("heading", { name: "How PracticeLab works" })).toBeInTheDocument();
    expect(screen.getByText(/Cases 1–4 are open/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Start case 1/ })).toHaveAttribute("href", `/practicelab/hypertension/${firstCase.id}`);
    fireEvent.click(screen.getByRole("button", { name: "Got it" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "How PracticeLab works" })).not.toBeInTheDocument());
  });

  it("Profile can show the introduction again", async () => {
    saved.value = { ...active() };
    const Profile = ProfileRoute.options.component as React.ComponentType;
    const Home = HomeRoute.options.component as React.ComponentType;
    render(<AppProvider><Profile /><Home /></AppProvider>);
    const button = await screen.findByRole("button", { name: "Show the introduction again" });
    expect(screen.queryByRole("heading", { name: "How PracticeLab works" })).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(await screen.findByRole("heading", { name: "How PracticeLab works" })).toBeInTheDocument();
    saved.value = undefined;
  });
});
