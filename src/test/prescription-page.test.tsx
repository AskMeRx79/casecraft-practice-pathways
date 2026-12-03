import { scenarioFor } from "@/lib/prescribing";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, emptyCaseProgress, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { RX_PAGE_RELEASE, catalogueSources, describeProduct, medicineCatalogue, quantityCheck, rxPageFor, searchCatalogue } from "@/lib/medicine-catalogue";
import { CaseRunner } from "@/components/CaseRunner";
import { followUpFields, resourcesFor } from "@/lib/care-plan";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const complex = hypertensionCases.find((c) => c.id === "complex")!;
// A finished coached attempt on case 4, so the test starts at the end of the case
const finished = { ...emptyCaseProgress(), mode: "guided" as const, revealed: ["adherence", "otc", "home", "bloods"], decisions: { "c4-evidence": "a", "c4-action": "a" }, decisionRecords: [{ decisionId: "c4-evidence", optionId: "a", sought: ["adherence", "otc", "home"], at: "2026-12-01T10:00:00.000Z", mode: "guided" as const }, { decisionId: "c4-action", optionId: "a", sought: ["adherence", "otc", "home", "bloods"], at: "2026-12-01T10:05:00.000Z", mode: "guided" as const }], completedAt: "2026-12-01T10:05:00.000Z" };
const asRole = (role: "learner" | "supervisor") => { h.saved = { ...loadSavedState({ migrations: [SEED_CLEANUP], role }), cases: { complex: finished } }; };
beforeEach(() => { h.saved = undefined; });

describe("Flexylen medicine catalogue (draft)", () => {
  it("is released to learners on the hypertension cases only (3 December 2026)", () => {
    expect(RX_PAGE_RELEASE).toEqual({ status: "approved", on: "2026-12-03" });
    expect(rxPageFor("complex", true)).toBe(true);
    expect(rxPageFor("complex", false)).toBe(true);
    expect(rxPageFor("foundation", true)).toBe(true);
    expect(rxPageFor("foundation", false)).toBe(true);
    expect(rxPageFor("lipids-cholesterol-high", false)).toBe(false);
    expect(rxPageFor("lipids-cholesterol-high", true)).toBe(false);
  });
  it("predictive search ranks only by what is typed: starts-with first, then contains", () => {
    expect(searchCatalogue("aml").map((m) => m.name)).toEqual(["Amlodipine"]);
    expect(searchCatalogue("")).toEqual([]);
    expect(searchCatalogue("zzz")).toEqual([]);
    expect(searchCatalogue("lo").map((m) => m.name)).toEqual(["Losartan", "Amiloride", "Amlodipine", "Atenolol", "Bisoprolol", "Carvedilol", "Chlortalidone", "Felodipine"]);
    // An alternative calcium channel blocker can be found when amlodipine is not tolerated
    expect(searchCatalogue("lerc").map((m) => m.name)).toEqual(["Lercanidipine"]);
    expect(scenarioFor("amlodipine-oedema")!.safeDrugs).toEqual(expect.arrayContaining(["lercanidipine", "losartan", "indapamide"]));
    expect(catalogueSources("Lercanidipine").map((x) => x.title)).toEqual(["BNF", "emc (product information)"]);
    expect(searchCatalogue("PRIL").map((m) => m.name)).toEqual(["Enalapril", "Lisinopril", "Perindopril erbumine", "Ramipril"]);
  });
  it("every medicine lists products with strengths, and never a dose or frequency", () => {
    for (const m of medicineCatalogue) {
      expect(m.products.length, m.id).toBeGreaterThan(0);
      for (const p of m.products) { expect(p.strengths.length).toBeGreaterThan(0); for (const s of p.strengths) expect(s).toMatch(/^[\d.]+ (mg|microgram)$/); }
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
    expect(within(screen.getByRole("list", { name: "Case steps" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["✓ Decision 1", "Debrief", "Prescription", "Finish"]);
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
    for (const next of [/Next: Safety/, /Next: Follow-up/, /Next: Counselling/, /Review care plan/]) fireEvent.click(screen.getByRole("button", { name: next }));
    // The prescription is written on green paper beside the form as the learner chooses
    const paper = r.container.querySelector("[data-prescription-paper]") as HTMLElement;
    expect(paper.getAttribute("data-signed")).toBe("no");
    expect(paper.querySelector("[data-paper-item]")!.textContent).toMatch(/Spironolactone 25 mg tablets.*Take one tablet each morning\..*Supply: 30 tablets \(28 days\)/);
    expect(paper.textContent).toMatch(/TRAINING SIMULATION/);
    fireEvent.click(screen.getByRole("button", { name: /Sign and submit/ }));
    // The result replaces the form on the same page
    expect(screen.queryByRole("list", { name: "Prescribing steps" })).toBeNull();
    const result = r.container.querySelector("[data-pad-result]") as HTMLElement;
    // Feedback in the same cards as the consultation debrief, in sentence case, with the signed prescription alongside
    expect(within(result).getByRole("heading", { name: "Prescription feedback" })).toBeVisible();
    expect(result.querySelector("[data-card='medicine']")!.getAttribute("data-choice")).toBe("unsafe");
    expect(within(result).getByText("Unsafe choice: do not prescribe")).toBeVisible();
    expect(result.textContent).not.toMatch(/REVIEW REQUIRED|NEEDS CORRECTIONS|Safety checks: Safety check/);
    expect(result.querySelector("[data-prescription-paper]")!.getAttribute("data-signed")).toBe("yes");
    expect(within(result).getByRole("button", { name: "Correct and resubmit" })).toBeVisible();
    const recorded = result.querySelector("[data-rx-recorded]") as HTMLElement;
    expect(recorded.textContent).toContain("Spironolactone tablets 25 mg · one tablet once daily · 28 days · 30 tablets");
    expect(recorded.querySelector("[data-quantity-check]")!.textContent).toBe("Quantity does not match: this dose, frequency and duration need 28.");
    expect(recorded.textContent).toContain("not marked automatically yet");
    // Revise goes back to the form; Finish goes to the last page
    fireEvent.click(within(result).getByRole("button", { name: /Finish the case/ }));
    // The finish page: one summary with the score, what to take away, and one main next step
    expect(screen.getByRole("heading", { name: "Case complete" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Simulated prescription pad" })).toBeNull();
    const finish = r.container.querySelector("[data-case-finish]") as HTMLElement;
    expect(finish.querySelector("[data-finish-score]")!.textContent).toMatch(/^\d+ \/ 14$/);
    expect(finish.querySelector("[data-finish-row='prescription']")!.getAttribute("data-ok")).toBe("no");
    expect(within(finish).getByText("Prescription needs correcting")).toBeVisible();
    expect(within(finish).getByRole("button", { name: /Try this case again/ })).toBeVisible();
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
    expect(screen.getByRole("button", { name: /Next: Safety/ })).toBeVisible();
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
  it("safety checks open the evidence and show what is reviewed, what can be opened and what is still needed", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    expect(r.container.querySelector("[data-pad-mode]")!.textContent).toBe("Practice mode");
    fireEvent.click(screen.getByRole("button", { name: "2. Safety checks" }));
    const row = (id: string) => r.container.querySelector(`[data-safety-row='${id}']`) as HTMLElement;
    // Bloods and OTC were opened in the consultation; standing BP was not
    expect(row("kidney").getAttribute("data-safety-status")).toBe("open-result");
    expect(row("standing").getAttribute("data-safety-status")).toBe("still-needed");
    expect(row("allergy").getAttribute("data-safety-status")).toBe("confirm");
    expect(row("pregnancy")).toBeNull();
    fireEvent.click(within(row("kidney")).getByRole("button", { name: /Kidney function/ }));
    expect(row("kidney").textContent).toMatch(/eGFR 38 \(was 49\), potassium 5\.2/);
    fireEvent.click(within(row("kidney")).getByRole("checkbox", { name: "Reviewed: Kidney function" }));
    expect(row("kidney").getAttribute("data-safety-status")).toBe("reviewed");
    expect(within(row("kidney")).getByText("Reviewed")).toBeVisible();
    // Something not asked in the consultation has to be obtained before it can be ticked
    fireEvent.click(within(row("standing")).getByRole("button", { name: /Standing BP/ }));
    expect(within(row("standing")).queryByRole("checkbox")).toBeNull();
    fireEvent.click(within(row("standing")).getByRole("button", { name: /Ask now/ }));
    expect(row("standing").textContent).toMatch(/148\/84 standing/);
    expect(row("standing").getAttribute("data-safety-status")).toBe("open-result");
    fireEvent.change(screen.getByLabelText("How this affects your plan"), { target: { value: "Potassium 5.2 rules out spironolactone." } });
  });
  it("follow-up gives each action its own timing, owner and method, and feeds the unchanged marking fields", async () => {
    expect(followUpFields([{ what: "Home BP log", when: "In 2 weeks", who: "The patient, at home", how: "Home monitoring, results sent in" }, { what: "Repeat U&Es (renal function, potassium, sodium)", when: "Within 1 week", who: "Practice pharmacist clinic", how: "Blood test at the practice" }, { what: "", when: "", who: "", how: "" }])).toEqual({ monitorDays: 7, monitoring: "Home BP log; Repeat U&Es (renal function, potassium, sodium)", followup: "Practice pharmacist clinic" });
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    fireEvent.click(screen.getByRole("button", { name: "3. Follow-up" }));
    const set = (label: string, value: string) => fireEvent.change(screen.getByRole("combobox", { name: label }), { target: { value } });
    set("What for action 1", "Home BP log"); set("When for action 1", "In 2 weeks"); set("Who for action 1", "The patient, at home"); set("How for action 1", "Home monitoring, results sent in");
    expect(r.container.querySelectorAll("[data-follow-up='complete']")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Add follow-up/ }));
    expect(r.container.querySelectorAll("[data-follow-up]")).toHaveLength(2);
    expect(screen.getByRole("combobox", { name: "Referral decision" })).toBeVisible();
    // Counselling: matched resources appear in practice mode because the plan includes a home BP log
    fireEvent.click(screen.getByRole("button", { name: /Next: Counselling/ }));
    for (const label of ["What we agreed", "When to seek help"]) expect(screen.getByLabelText(label)).toBeVisible();
    const cards = r.container.querySelector("[data-plan-resources]") as HTMLElement;
    expect(within(cards).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(resourcesFor([{ what: "Home BP log", when: "In 2 weeks", who: "x", how: "y" }]).map((x) => x.url));
    expect(cards.textContent).toMatch(/British Heart Foundation/);
    // Review care plan: an editable summary before submitting
    fireEvent.click(screen.getByRole("button", { name: /Review care plan/ }));
    const review = r.container.querySelector("[data-care-plan-review]") as HTMLElement;
    expect(review.textContent).toMatch(/Home BP log: in 2 weeks, The patient, at home, home monitoring, results sent in/);
    expect(screen.getByRole("button", { name: /Submit plan/ })).toBeVisible();
    fireEvent.click(within(review).getByRole("button", { name: "Edit Agreed actions and who follows up" }));
    expect(r.container.querySelector("[data-follow-ups]")).not.toBeNull();
  });
  it("resources only match the plan: none without a home BP log", () => {
    expect(resourcesFor([])).toEqual([]);
    expect(resourcesFor([{ what: "Clinic BP check", when: "In 2 weeks", who: "x", how: "y" }])).toEqual([]);
    for (const x of resourcesFor([{ what: "Home BP log", when: "In 2 weeks", who: "x", how: "y" }])) expect(x.url).toMatch(/^https:\/\/(www\.bhf\.org\.uk|bihsoc\.org)\//);
  });
});
