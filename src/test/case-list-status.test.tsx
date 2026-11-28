import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

vi.mock("@/lib/idb", () => ({ idbGet: async () => undefined, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params }: { children: React.ReactNode; to: string; params?: Record<string, string> }) => (
    <a href={params?.["caseId"] ? `${to.replace("$caseId", params["caseId"])}` : to}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { hypertensionCases } from "@/lib/data";
import { coreCases, comparisonCases, caseStarted, caseStatus, matchesFilter, filterCounts, nextCaseId, caseUnlocked, type CaseStatus } from "@/lib/case-list";
import { AppProvider } from "@/lib/store";
import { Academy } from "@/components/Academy";

const empty = { cases: {}, prescribingAttempts: [], prescriptionDrafts: {} } as const;
const progress = (p: Partial<{ revealed: string[]; decisions: Record<string, string>; completedAt: string }>) => ({ revealed: [], decisions: {}, decisionRecords: [], notes: "", ...p });
const statusMap = (state: Parameters<typeof caseStatus>[1], completed: Set<string>, educator = false) =>
  Object.fromEntries(hypertensionCases.map((c) => [c.id, caseStatus(c.id, state, completed, educator)])) as Record<string, CaseStatus>;

describe("case status helpers", () => {
  it("treats any saved work as started", () => {
    const id = coreCases[0]!.id;
    expect(caseStarted(id, empty as never)).toBe(false);
    expect(caseStarted(id, { ...empty, cases: { [id]: progress({ revealed: ["bp"] }) } } as never)).toBe(true);
    expect(caseStarted(id, { ...empty, cases: { [id]: progress({ decisions: { d1: "a" } }) } } as never)).toBe(true);
    expect(caseStarted(id, { ...empty, prescriptionDrafts: { [id]: {} } } as never)).toBe(true);
    expect(caseStarted(id, { ...empty, prescribingAttempts: [{ caseId: id }] } as never)).toBe(true);
  });

  it("gives locked priority, then completed safely, then in progress", () => {
    const [a, , , , e] = coreCases;
    const none = new Set<string>();
    const started = { ...empty, cases: { [a!.id]: progress({ revealed: ["x"] }), [e!.id]: progress({ revealed: ["x"] }) } } as never;
    expect(caseStatus(a!.id, empty as never, none, false)).toBe("not-started");
    expect(caseStatus(a!.id, started, none, false)).toBe("in-progress");
    expect(caseStatus(a!.id, started, new Set([a!.id]), false)).toBe("completed");
    expect(caseStatus(e!.id, started, none, false)).toBe("locked");
    expect(caseStatus(e!.id, started, none, true)).toBe("in-progress");
  });

  it("never changes the unlocking rule", () => {
    const none = new Set<string>();
    const s = statusMap(empty as never, none);
    for (const c of hypertensionCases) expect(s[c.id] === "locked").toBe(!caseUnlocked(c.id, none, false));
  });

  it("maps filters to statuses and counts every case under All", () => {
    expect(matchesFilter("locked", "todo")).toBe(true);
    expect(matchesFilter("not-started", "todo")).toBe(true);
    expect(matchesFilter("in-progress", "todo")).toBe(false);
    expect(matchesFilter("completed", "completed")).toBe(true);
    expect(matchesFilter("locked", "all")).toBe(true);
    const counts = filterCounts(["locked", "not-started", "in-progress", "completed", "completed"]);
    expect(counts).toEqual({ all: 5, todo: 2, "in-progress": 1, completed: 2 });
    expect(counts.all).toBe(counts.todo + counts["in-progress"] + counts.completed);
  });

  it("puts Up next on the first open core case that is not completed", () => {
    expect(nextCaseId(statusMap(empty as never, new Set()))).toBe(coreCases[0]!.id);
    const firstTwo = new Set(coreCases.slice(0, 2).map((c) => c.id));
    expect(nextCaseId(statusMap(empty as never, firstTwo))).toBe(coreCases[2]!.id);
    const allCore = new Set(coreCases.map((c) => c.id));
    expect(nextCaseId(statusMap(empty as never, allCore))).toBeUndefined();
  });
});

describe("compact case list", () => {
  it("lists every case as a list item with status, filters with aria-pressed and Up next on case 1", async () => {
    render(<AppProvider><Academy /></AppProvider>);
    await screen.findByRole("heading", { name: `Core pathway · ${coreCases.length} cases` });
    const lists = screen.getAllByRole("list");
    const items = lists.flatMap((l) => within(l).queryAllByRole("listitem")).filter((li) => li.querySelector("[data-case-status]"));
    expect(items).toHaveLength(hypertensionCases.length);
    const all = screen.getByRole("button", { name: `All ${hypertensionCases.length}` });
    expect(all).toHaveAttribute("aria-pressed", "true");
    const upNext = document.querySelector("[data-up-next]");
    expect(upNext?.textContent).toContain(coreCases[0]!.title);
    expect(upNext?.textContent).toContain("Up next");
    const locked = coreCases.length - 4;
    fireEvent.click(screen.getByRole("button", { name: /^To do/ }));
    expect(screen.getByRole("button", { name: /^To do/ })).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelectorAll("[data-case-status]")).toHaveLength(hypertensionCases.length);
    fireEvent.click(screen.getByRole("button", { name: "Completed 0" }));
    expect(document.querySelectorAll("[data-case-status]")).toHaveLength(0);
    expect(screen.getByText(/No core pathway cases/)).toBeVisible();
    fireEvent.click(all);
    expect(document.querySelectorAll('[data-case-status="locked"]')).toHaveLength(locked);
    expect(screen.getAllByRole("link", { name: /Open case/ })).toHaveLength(4 + comparisonCases.length);
  });
});
