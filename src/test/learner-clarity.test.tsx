import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

vi.mock("@/lib/idb", () => ({ idbGet: async () => undefined, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params }: { children: React.ReactNode; to: string; params?: Record<string, string> }) => (
    <a href={params?.["caseId"] ? `${to.replace("$caseId", params["caseId"])}` : to}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { hypertensionCases } from "@/lib/data";
import { coreCases, comparisonCases, caseCountLabel, unlockHint, caseUnlocked } from "@/lib/case-list";
import { learningStreak, completedCaseMinutes, completedCaseCount } from "@/lib/learner-stats";
import { AppProvider, loadSavedState, SEED_CLEANUP, type AppState } from "@/lib/store";
import { Academy } from "@/components/Academy";
import { Route as HomeRoute } from "@/routes/index";

const fresh = () => loadSavedState({ migrations: [SEED_CLEANUP] });

describe("single case list", () => {
  it("derives core and comparison counts from the case data, with comparisons after the core path", () => {
    expect(coreCases.length + comparisonCases.length).toBe(hypertensionCases.length);
    expect(comparisonCases.length).toBeGreaterThan(0);
    const lastCore = Math.max(...coreCases.map((c) => hypertensionCases.indexOf(c)));
    expect(comparisonCases.every((c) => hypertensionCases.indexOf(c) > lastCore)).toBe(true);
    expect(caseCountLabel()).toBe(`${coreCases.length}-case pathway + ${comparisonCases.length} optional comparisons`);
  });

  it("keeps the unlocking rule and explains how to open a locked case", () => {
    const none = new Set<string>();
    expect(coreCases.slice(0, 4).every((c) => caseUnlocked(c.id, none, false))).toBe(true);
    expect(caseUnlocked(coreCases[4]!.id, none, false)).toBe(false);
    expect(caseUnlocked(coreCases[4]!.id, none, true)).toBe(true);
    expect(comparisonCases.every((c) => caseUnlocked(c.id, none, false))).toBe(true);
    expect(unlockHint(coreCases[4]!.id, none)).toBe("Complete cases 1–4 to unlock");
    const firstThree = new Set(coreCases.slice(0, 3).map((c) => c.id));
    expect(unlockHint(coreCases[4]!.id, firstThree)).toBe("Complete case 4 to unlock");
  });

  it("renders the core pathway then a labelled optional comparisons section, without demo or educator text", async () => {
    render(<AppProvider><Academy /></AppProvider>);
    expect(await screen.findByRole("heading", { name: `Core pathway · ${coreCases.length} cases` })).toBeVisible();
    expect(screen.getByRole("heading", { name: /Optional comparisons/ })).toBeVisible();
    expect(screen.getAllByText(/Comparison \d/)).toHaveLength(comparisonCases.length);
    expect(screen.getByRole("button", { name: "Complete cases 1–4 to unlock" })).toBeDisabled();
    const text = document.body.textContent ?? "";
    for (const hidden of ["DEMO", "Educator preview", "Example ICB", "Direct source", "educator review pending", "Original 17-case"]) expect(text).not.toContain(hidden);
  });
});

describe("no pretend learner data", () => {
  it("starts a fresh learner with no name, confidence ratings, sync date or profile identity", () => {
    const s = fresh();
    expect(s.settings.learnerName).toBe("");
    expect(s.confidence).toEqual({});
    expect(s.lastSynced).toBeUndefined();
    expect([s.settings.role, s.settings.region, s.settings.organisation]).toEqual(["", "", ""]);
    expect(learningStreak(s)).toBe(0);
    expect(completedCaseMinutes(s)).toBe(0);
    expect(completedCaseCount(s)).toBe(0);
  });

  it("computes the streak from distinct local activity days", () => {
    const now = new Date(2026, 10, 28, 15);
    const at = (d: number) => new Date(2026, 10, d, 10).toISOString();
    const ev = (d: number) => ({ id: String(d), type: "case_decision", detail: "", at: at(d), synced: true });
    const s = { ...fresh(), events: [ev(28), ev(27), ev(27), ev(25)] };
    expect(learningStreak(s, now)).toBe(2);
    expect(learningStreak({ ...s, events: [ev(27)] }, now)).toBe(1);
    expect(learningStreak({ ...s, events: [ev(26), ev(27)] }, now)).toBe(2);
  });

  it("derives estimated case time from completed cases only", () => {
    const [a, b] = hypertensionCases;
    const s = { ...fresh(), cases: { [a!.id]: { revealed: [], decisions: {}, decisionRecords: [], notes: "", completedAt: "2026-11-27T10:00:00Z" }, [b!.id]: { revealed: ["x"], decisions: {}, decisionRecords: [], notes: "" } } };
    expect(completedCaseMinutes(s)).toBe(a!.minutes);
    expect(completedCaseCount(s)).toBe(1);
  });

  it("home shows Welcome, a name prompt, and no streak or fixed CPD hours on a fresh state", async () => {
    const Home = (HomeRoute as unknown as { options: { component: () => React.ReactElement } }).options.component;
    render(<AppProvider><Home /></AppProvider>);
    expect(screen.getByRole("heading", { name: "Welcome" })).toBeVisible();
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/Amara|learning streak|hours logged|14\.5/);
    expect(text).toContain("0 cases completed · 0 reflections");
    expect(text).toContain(caseCountLabel());
    fireEvent.change(screen.getByLabelText("What should we call you?"), { target: { value: "Sam" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Sam" })).toBeVisible());
  });
});

describe("one-time seed clean-up", () => {
  const seeded = {
    lastSynced: "2026-11-14T08:02:00Z",
    confidence: { assessment: 75, reasoning: 70, pharmacology: 80, monitoring: 60, safety: 65, documentation: 70 },
    settings: { profession: "pharm", role: "PCN Clinical Pharmacist", region: "North West", organisation: "Example ICB", advisor: "consultant", largeText: true, reduceMotion: false, analytics: false },
  } as unknown as Partial<AppState>;
  const progress = { cases: { foundation: { revealed: ["symptoms"], decisions: { f1: "a" }, decisionRecords: [], notes: "mine", completedAt: "2026-11-20T10:00:00Z" } } };

  it("clears exactly the old seed values and keeps real progress and choices", () => {
    const s = loadSavedState({ ...seeded, ...progress });
    expect(s.lastSynced).toBeUndefined();
    expect(s.confidence).toEqual({});
    expect(s.settings).toMatchObject({ learnerName: "", profession: "", role: "", region: "", organisation: "", advisor: "consultant", largeText: true, analytics: false });
    expect(s.cases).toEqual(progress.cases);
    expect(s.migrations).toContain(SEED_CLEANUP);
  });

  it("keeps values the learner changed, and never runs twice", () => {
    const changed = { ...seeded, lastSynced: "2026-11-27T09:00:00Z", confidence: { ...seeded.confidence, safety: 90 }, settings: { ...seeded.settings!, region: "London" } } as Partial<AppState>;
    const s = loadSavedState(changed);
    expect(s.lastSynced).toBe("2026-11-27T09:00:00Z");
    expect(s.confidence["safety"]).toBe(90);
    expect(s.settings).toMatchObject({ profession: "pharm", region: "London", role: "", organisation: "" });
    const again = loadSavedState({ ...seeded, migrations: [SEED_CLEANUP] });
    expect(again.settings.role).toBe("PCN Clinical Pharmacist");
    expect(again.lastSynced).toBe("2026-11-14T08:02:00Z");
  });
});
