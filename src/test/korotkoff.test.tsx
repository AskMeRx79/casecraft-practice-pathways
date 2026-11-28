import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { DRAFT_BADGE } from "@/lib/topics";
import { KOROTKOFF_RELEASE, judge, korotkoffCases, korotkoffGovernance, korotkoffLinks, korotkoffSteps, nearest2, phaseAt, plan } from "@/lib/korotkoff";
import { KorotkoffTrainer, korotkoffVisible } from "@/components/KorotkoffTrainer";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children: React.ReactNode; to: string; className?: string }) => <a className={className} href={to}>{children}</a>,
}));
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
beforeEach(() => { h.saved = undefined; });

describe("Korotkoff logic", () => {
  const c = { systolic: 148, diastolic: 92 };
  it("phase I starts at systolic and sounds stop at diastolic (phase V)", () => {
    expect(phaseAt(150, c)).toBe("silent-above");
    expect(phaseAt(148, c)).toBe("I");
    expect(phaseAt(130, c)).toBe("II");
    expect(phaseAt(110, c)).toBe("III");
    expect(phaseAt(96, c)).toBe("IV");
    expect(phaseAt(92, c)).toBe("silent-below");
  });
  it("every case: inflate ~30 above systolic, audible beats only between systolic and diastolic, phases in order", () => {
    const order = ["silent-above", "I", "II", "III", "IV", "silent-below"];
    for (const k of korotkoffCases) {
      const p = plan(k);
      expect(p.start).toBeGreaterThanOrEqual(k.systolic + 30);
      expect(p.start - k.systolic).toBeLessThan(40);
      const audible = p.beats.filter((b) => !b.phase.startsWith("silent"));
      expect(audible.length).toBeGreaterThan(10);
      for (const b of audible) { expect(b.pressure).toBeLessThanOrEqual(k.systolic); expect(b.pressure).toBeGreaterThan(k.diastolic); }
      const idx = p.beats.map((b) => order.indexOf(b.phase));
      expect(idx).toEqual([...idx].sort((a, b) => a - b));
      expect(new Set(p.beats.map((b) => b.phase)).size).toBe(6);
    }
  });
  it("records to the nearest 2 mmHg and judges within 4 mmHg", () => {
    expect(nearest2(147.2)).toBe(148);
    expect(nearest2(91)).toBe(92);
    expect(judge(148, 146)).toEqual({ ok: true, diff: -2 });
    expect(judge(92, 100)).toEqual({ ok: false, diff: 8 });
    expect(judge(92, undefined).ok).toBe(false);
  });
  it("steps teach the key technique points; sources are cited", () => {
    const all = korotkoffSteps.join(" ");
    for (const w of ["radial pulse", "brachial artery", "20–30 mmHg above", "2–3 mmHg per second", "systolic", "diastolic", "nearest 2 mmHg"]) expect(all).toContain(w);
    expect(korotkoffLinks.map((l) => l.label).join(" ")).toMatch(/BIHS.*Pickering.*NG136/);
    expect(korotkoffGovernance().source).toMatch(/NG136/);
  });
});

describe("Korotkoff trainer (released)", () => {
  afterEach(() => vi.useRealTimers());
  it("is released: learners see it without a draft badge; the draft gate still works", async () => {
    expect(KOROTKOFF_RELEASE).toEqual({ status: "approved", on: "2026-11-28" });
    expect(korotkoffGovernance().status).toBe("approved");
    expect(korotkoffVisible("learner", { status: "draft" })).toBe(false);
    expect(korotkoffVisible("supervisor", { status: "draft" })).toBe(true);
    expect(korotkoffGovernance({ status: "draft" }).status).toBe("draft");
    asRole("learner");
    render(<AppProvider><KorotkoffTrainer /></AppProvider>);
    expect(await screen.findByRole("heading", { name: /hear the Korotkoff sounds/ })).toBeVisible();
    expect(screen.queryByText(DRAFT_BADGE)).toBeNull();
  });
  it("learners: simulated label; mark systolic and diastolic and get feedback", async () => {
    asRole("learner");
    render(<AppProvider><KorotkoffTrainer /></AppProvider>);
    expect(await screen.findByRole("heading", { name: /hear the Korotkoff sounds/ })).toBeVisible();
    expect(screen.getByText(/Simulated sound, generated in the app/)).toBeVisible();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: /Start deflating/ }));
    const p = plan(korotkoffCases[0]);
    const at = (pressure: number) => 1.5 + (p.start - pressure) / 2.5;
    act(() => { vi.advanceTimersByTime(at(148) * 1000 + 20); });
    fireEvent.click(screen.getByRole("button", { name: "First tap: systolic" }));
    act(() => { vi.advanceTimersByTime((at(92) - at(148)) * 1000); });
    fireEvent.click(screen.getByRole("button", { name: "Sounds gone: diastolic" }));
    const result = document.querySelector("[data-korotkoff-result]") as HTMLElement;
    expect(result.textContent).toMatch(/actual 148\/92/);
    expect(result.textContent).toMatch(/Systolic: (spot on|2 mmHg (high|low)) ✓ close/);
    expect(result.textContent).toMatch(/Diastolic: (spot on|2 mmHg (high|low)) ✓ close/);
  });
  it("show-me mode names the phase as the cuff deflates", async () => {
    asRole("supervisor");
    render(<AppProvider><KorotkoffTrainer /></AppProvider>);
    await screen.findByRole("heading", { name: /hear the Korotkoff sounds/ });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Show me the phases" }));
    fireEvent.click(screen.getByRole("button", { name: /Start deflating/ }));
    const p = plan(korotkoffCases[0]);
    act(() => { vi.advanceTimersByTime((1.5 + (p.start - 145) / 2.5) * 1000); });
    expect(document.querySelector("[data-phase]")!.getAttribute("data-phase")).toBe("I");
    act(() => { vi.advanceTimersByTime(((145 - 88) / 2.5) * 1000); });
    expect(document.querySelector("[data-phase]")!.getAttribute("data-phase")).toBe("silent-below");
  });
});
