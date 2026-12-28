import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { AppProvider, emptyCaseProgress, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { missions } from "@/lib/data";
import { takeAways } from "@/lib/assessment-pilot";

// Design pass: less text on the case list, Missions and Advisor pages (28 December 2026).
const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));
import { Academy } from "@/components/Academy";
import { Route as MissionsRoute } from "@/routes/missions";
import { Route as AdvisorRoute } from "@/routes/advisor";
const Missions = (MissionsRoute as unknown as { options: { component: () => React.ReactElement } }).options.component;
const Advisor = (AdvisorRoute as unknown as { options: { component: () => React.ReactElement } }).options.component;
const learner = (extra: Record<string, unknown> = {}) => { h.saved = { ...loadSavedState({ migrations: [SEED_CLEANUP], role: "learner" }), ...extra }; };
beforeEach(() => learner());

describe("Less text for learners", () => {
  it("case list: no stage tiles, sample debrief or placeholder goals; one unlock hint; the development map is folded away", async () => {
    const r = render(<AppProvider><Academy /></AppProvider>);
    await screen.findByRole("heading", { name: /Core pathway/ });
    const text = r.container.textContent!;
    expect(text).not.toMatch(/illustrative example/);
    expect(text).not.toMatch(/Assess BP, symptoms and patient-specific risks/);
    expect(text).toMatch(/Confirm hypertension with ABPM\/HBPM/);
    expect(screen.queryByRole("link", { name: /^Escalate$/ })).toBeNull();
    expect(screen.getAllByText(/to unlock/)).toHaveLength(1);
    expect(screen.getByText("Complete cases 1–4 to unlock")).toBeVisible();
    expect(r.container.querySelector("[data-dev-map]")!.hasAttribute("open")).toBe(false);
    expect(text).not.toMatch(/Fictional · /);
  });
  it("missions: a new learner sees the two general missions and a count of the rest", async () => {
    const r = render(<AppProvider><Missions /></AppProvider>);
    await screen.findByText("Take it into practice");
    expect(screen.getAllByRole("radiogroup", { name: "Did you apply this?" })).toHaveLength(2);
    expect(r.container.querySelector("[data-missions-waiting]")!.textContent).toBe(`${missions.length - 2} more missions appear as you start cases.`);
  });
  it("missions: a started case adds its mission, worded as its first take-away point", async () => {
    learner({ cases: { foundation: { ...emptyCaseProgress(), decisions: { f1: "a" } } } });
    render(<AppProvider><Missions /></AppProvider>);
    await screen.findByText("Apply: Newly Raised Blood Pressure");
    expect(screen.getByText(`In your next suitable review: ${takeAways["foundation"]!.points[0]}`)).toBeVisible();
    expect(screen.getAllByRole("radiogroup", { name: "Did you apply this?" })).toHaveLength(3);
  });
  it("advisor: learners are not shown the educator-only note", async () => {
    const r = render(<AppProvider><Advisor /></AppProvider>);
    await screen.findByText("The Advisor Ladder");
    expect(within(r.container).queryByText(/Educators can answer queries/)).toBeNull();
  });
});
