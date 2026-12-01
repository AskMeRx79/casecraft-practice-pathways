import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, emptyCaseProgress, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { RX_PAGE_RELEASE, describeProduct, medicineCatalogue, quantityCheck, rxPageFor, searchCatalogue } from "@/lib/medicine-catalogue";
import { CaseRunner } from "@/components/CaseRunner";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const complex = hypertensionCases.find((c) => c.id === "complex")!;
// A finished coached attempt on case 4, so the test starts at the end of the case
const finished = { ...emptyCaseProgress(), mode: "guided" as const, revealed: ["adherence", "otc", "home", "bloods"], decisions: { "c4-evidence": "a", "c4-action": "a" }, decisionRecords: [{ decisionId: "c4-evidence", optionId: "a", sought: ["adherence", "otc", "home"], at: "2026-12-01T10:00:00.000Z", mode: "guided" as const }, { decisionId: "c4-action", optionId: "a", sought: ["adherence", "otc", "home", "bloods"], at: "2026-12-01T10:05:00.000Z", mode: "guided" as const }], completedAt: "2026-12-01T10:05:00.000Z" };
const asRole = (role: "learner" | "supervisor") => { h.saved = { ...loadSavedState({ migrations: [SEED_CLEANUP], role }), cases: { complex: finished } }; };
beforeEach(() => { h.saved = undefined; });

describe("Flexylen medicine catalogue (draft)", () => {
  it("is a draft pilot on case 4 for the educator view only", () => {
    expect(RX_PAGE_RELEASE.status).toBe("draft");
    expect(rxPageFor("complex", true)).toBe(true);
    expect(rxPageFor("complex", false)).toBe(false);
    expect(rxPageFor("foundation", true)).toBe(false);
  });
  it("predictive search ranks only by what is typed: starts-with first, then contains", () => {
    expect(searchCatalogue("aml").map((m) => m.name)).toEqual(["Amlodipine"]);
    expect(searchCatalogue("")).toEqual([]);
    expect(searchCatalogue("zzz")).toEqual([]);
    expect(searchCatalogue("lo").map((m) => m.name)).toEqual(["Losartan", "Amlodipine", "Atenolol", "Bisoprolol", "Felodipine", "Labetalol"]);
    expect(searchCatalogue("PRIL").map((m) => m.name)).toEqual(["Lisinopril", "Ramipril"]);
  });
  it("every medicine lists products with strengths, and never a dose or frequency", () => {
    for (const m of medicineCatalogue) {
      expect(m.products.length, m.id).toBeGreaterThan(0);
      for (const p of m.products) { expect(p.strengths.length).toBeGreaterThan(0); for (const s of p.strengths) expect(s).toMatch(/^[\d.]+ mg$/); }
      expect(JSON.stringify(m)).not.toMatch(/daily|once|twice|starting dose/i);
    }
    expect(medicineCatalogue.find((m) => m.id === "amlodipine")!.products[0]!.strengths).toEqual(["2.5 mg", "5 mg", "10 mg"]);
  });
  it("quantity check is arithmetic only", () => {
    const p = { form: "Tablets", unit: "tablet", strength: "5 mg", units: "One", frequency: "Once daily", days: "28", quantity: "28" };
    expect(quantityCheck(p)).toEqual({ needed: 28, given: 28, ok: true });
    expect(quantityCheck({ ...p, frequency: "Twice daily" })).toEqual({ needed: 56, given: 28, ok: false });
    expect(quantityCheck({ ...p, units: "" })).toBeUndefined();
    expect(describeProduct("Amlodipine", p)).toBe("Amlodipine tablets 5 mg · one tablet once daily · 28 days · 28 tablets");
  });
});

describe("Prescription on its own page (draft pilot, case 4)", () => {
  const start = async () => { asRole("supervisor"); const r = render(<AppProvider><CaseRunner c={complex} /></AppProvider>); await screen.findByRole("region", { name: "Assessment debrief" }); return r; };
  it("the end of the case is three pages: debrief, prescription, finish", async () => {
    const r = await start();
    expect(within(screen.getByRole("list", { name: "Case steps" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["✓ Decision 1", "✓ Decision 2", "Debrief", "Prescription", "Finish"]);
    // Debrief page: no pad and no wrap-up
    expect(screen.queryByRole("region", { name: "Simulated prescription pad" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Structured debrief" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    // Prescription page: the pad alone
    expect(screen.getByRole("region", { name: "Simulated prescription pad" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Assessment debrief" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Structured debrief" })).toBeNull();
    expect(r.container.querySelector("[data-catalogue-rx]")).not.toBeNull();
  });
  it("medicine is a predictive search; the learner then chooses strength, dose, frequency, duration and quantity", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    const search = screen.getByRole("combobox", { name: "Search for a medicine" });
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.change(search, { target: { value: "aml" } });
    expect(within(screen.getByRole("listbox")).getAllByRole("option").map((o) => o.textContent)).toEqual(["AmlodipineCalcium channel blocker"]);
    fireEvent.change(search, { target: { value: "spiro" } });
    fireEvent.keyDown(search, { key: "Enter" });
    const pad = r.container.querySelector("[data-catalogue-rx]") as HTMLElement;
    expect(within(r.container.querySelector("[data-selected-medicine='spironolactone']") as HTMLElement).getByText("Spironolactone")).toBeVisible();
    // Strengths come from the catalogue; nothing is pre-selected
    expect(within(pad).getAllByRole("radio").map((x) => x.textContent)).toEqual(["25 mg", "50 mg", "100 mg"]);
    for (const x of within(pad).getAllByRole("radio")) expect(x).toHaveAttribute("aria-checked", "false");
    for (const label of ["Action", "Dose", "Frequency", "Route", "Duration"]) expect((within(pad).getByRole("combobox", { name: label }) as HTMLSelectElement).value).toBe("");
    expect((within(pad).getByLabelText("Quantity") as HTMLInputElement).value).toBe("");
    fireEvent.click(within(pad).getByRole("radio", { name: "Tablets 25 mg" }));
    const pick = (label: string, value: string) => fireEvent.change(within(pad).getByRole("combobox", { name: label }), { target: { value } });
    pick("Action", "initiate"); pick("Dose", "One"); pick("Frequency", "Once daily"); pick("Route", "Oral"); pick("Duration", "28");
    fireEvent.change(within(pad).getByLabelText("Quantity"), { target: { value: "30" } });
    fireEvent.change(within(pad).getByLabelText("Patient directions"), { target: { value: "Take one tablet each morning." } });
    fireEvent.click(within(pad).getByRole("checkbox"));
    fireEvent.change(within(pad).getByLabelText("Your reason"), { target: { value: "Fourth-line agent for resistant hypertension." } });
    for (const next of [/Review prescription/, /Next: Follow-up/, /Next: Counsel and record/]) fireEvent.click(screen.getByRole("button", { name: next }));
    fireEvent.click(screen.getByRole("button", { name: /Submit plan/ }));
    // The result replaces the form on the same page
    expect(screen.queryByRole("list", { name: "Prescribing steps" })).toBeNull();
    const result = r.container.querySelector("[data-pad-result]") as HTMLElement;
    expect(within(result).getByText(/UNSAFE/)).toBeVisible();
    const recorded = result.querySelector("[data-rx-recorded]") as HTMLElement;
    expect(recorded.textContent).toContain("Spironolactone tablets 25 mg · one tablet once daily · 28 days · 30 tablets");
    expect(recorded.querySelector("[data-quantity-check]")!.textContent).toBe("Quantity does not match: this dose, frequency and duration need 28.");
    expect(recorded.textContent).toContain("not marked automatically yet");
    // Revise goes back to the form; Finish goes to the last page
    fireEvent.click(within(result).getByRole("button", { name: /Finish the case/ }));
    expect(screen.getByRole("heading", { name: "Structured debrief" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Simulated prescription pad" })).toBeNull();
    expect(screen.getByRole("button", { name: /Replay/ })).toBeVisible();
  });
  it("the pad has a Prescribe / Do not prescribe switch; not prescribing asks for a reason and what you will do instead", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    const pad = r.container.querySelector("[data-catalogue-rx]") as HTMLElement;
    expect(screen.getByRole("tab", { name: "Prescribe" })).toHaveAttribute("aria-selected", "true");
    expect(within(pad).getByRole("heading", { name: "Prescription pad" })).toBeVisible();
    expect(within(pad).getByText("SIMULATION ONLY")).toBeVisible();
    for (const row of ["Simulated patient", "Medicine", "Strength and form", "Dose and frequency", "Route", "Duration", "Quantity", "Patient directions"]) expect(within(pad).getByText(row)).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Do not prescribe" }));
    expect(within(pad).getByRole("heading", { name: "Do not prescribe" })).toBeVisible();
    expect(within(pad).queryByRole("combobox", { name: "Search for a medicine" })).toBeNull();
    fireEvent.change(within(pad).getByRole("combobox", { name: "Reason for decision" }), { target: { value: "stop/change" } });
    fireEvent.change(within(pad).getByLabelText("Your reason"), { target: { value: "Stop the ibuprofen and repeat U&Es this week." } });
    expect(screen.getByRole("button", { name: /Review care plan/ })).toBeVisible();
  });
  it("changing the medicine clears the product choices", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    fireEvent.change(screen.getByRole("combobox", { name: "Search for a medicine" }), { target: { value: "aml" } });
    fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: /Amlodipine/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Tablets 5 mg" }));
    fireEvent.click(screen.getByRole("button", { name: /Change medicine/ }));
    expect(r.container.querySelector("[data-selected-medicine]")).toBeNull();
    expect(screen.getByRole("combobox", { name: "Search for a medicine" })).toBeVisible();
  });
});
