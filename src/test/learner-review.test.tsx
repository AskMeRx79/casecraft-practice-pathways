import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { clinicVisits } from "@/lib/clinic-visits";
import { reviewVisits } from "@/lib/assessment-pilot";
import { itemSources } from "@/lib/item-sources";
import { CaseRunner } from "@/components/CaseRunner";

// Fixes from a review of case 1 played as a new learner (28 December 2026).
const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
beforeEach(() => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role: "learner" }); localStorage.clear(); vi.stubGlobal("Audio", class { volume = 1; play() { return Promise.resolve(); } pause() { /* no-op */ } }); });
const c = hypertensionCases.find((x) => x.id === "foundation")!;
const v = clinicVisits["foundation"]!;

/** Plays case 1's first visit as a learner and submits the right answer. */
async function firstVisit() {
  const r = render(<AppProvider><CaseRunner c={c} /></AppProvider>);
  await screen.findByRole("heading", { name: c.title });
  fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
  fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
  for (const [n, st] of v.stages.entries()) { fireEvent.click(screen.getByRole("button", { name: st.bank.find((i) => i.kind === "key")!.label })); fireEvent.click(screen.getByRole("button", { name: n < v.stages.length - 1 ? /^Next:/ : /Go to the decision/ })); }
  fireEvent.click(screen.getByRole("radio", { name: v.pilot.decisions[0]!.options.find((o) => o.quality === "best")!.text }));
  fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
  return r;
}

describe("Learner review fixes", () => {
  it("a learner on a released clinic visit never sees the draft label", async () => {
    const r = await firstVisit();
    expect(screen.getByRole("region", { name: "Assessment debrief" })).toBeVisible();
    expect(r.container.querySelector("[data-draft-badge]")).toBeNull();
  });
  it("jumping to Finish does not tick the skipped results visit, and the page says the case is not finished", async () => {
    const r = await firstVisit();
    const steps = () => within(r.container.querySelector("[data-case-steps]") as HTMLElement);
    fireEvent.click(steps().getByRole("button", { name: "Finish" }));
    expect(steps().getAllByRole("listitem").map((li) => li.textContent)).toEqual(["✓ Decision 1", "✓ Debrief", "Results visit", "Finish"]);
    expect(screen.getByRole("heading", { name: "Not finished yet" })).toBeVisible();
    expect(r.container.querySelector("[data-case-finish]")!.getAttribute("data-unfinished")).toBe("yes");
    expect(screen.queryByRole("heading", { name: "Case complete" })).toBeNull();
  });
  it("case 1's results visit offers a statin discussion at QRISK3 12% (NICE NG238 1.6.7)", () => {
    const item = reviewVisits["foundation"]!.stage.bank.find((i) => i.id === "f2:statin")!;
    expect(item.kind).toBe("useful");
    expect(item.label).toMatch(/statin/);
    expect(item.result).toMatch(/Atorvastatin 20 mg/);
    expect(itemSources["foundation|review|f2:statin"]).toEqual(["NG238 1.6.7"]);
    expect(reviewVisits["foundation"]!.explain).toMatch(/statin/);
  });
  it("the prescription pad will not move on to Safety until the medicine is fully written", async () => {
    const r = await firstVisit();
    fireEvent.click(screen.getByRole("button", { name: /the results visit/ }));
    const rv = reviewVisits["foundation"]!;
    fireEvent.click(screen.getByRole("button", { name: rv.stage.bank.find((i) => i.kind === "key")!.label }));
    fireEvent.click(screen.getByRole("radio", { name: rv.decision.options.find((o) => o.quality === "best")!.text }));
    fireEvent.click(screen.getByRole("radio", { name: /Yes: start or change a medicine/ }));
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    expect(screen.getByRole("button", { name: /Next: Safety/ })).toBeDisabled();
    expect(r.container.querySelector("[data-rx-incomplete]")).not.toBeNull();
    // Choosing the medicine alone is not enough: the strength, dose and supply are still missing
    fireEvent.change(screen.getByLabelText("Search for a medicine"), { target: { value: "ramipril" } });
    fireEvent.click(screen.getByRole("option", { name: /Ramipril/ }));
    expect(screen.getByRole("button", { name: /Next: Safety/ })).toBeDisabled();
    // "Do not prescribe" is never blocked
    fireEvent.click(screen.getByRole("tab", { name: "Do not prescribe" }));
    expect(screen.getByRole("button", { name: /Next: Safety/ })).toBeEnabled();
  });
});
