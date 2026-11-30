import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { emptyPrescription, markPrescription, safetyChecksFor, scenarioFor } from "@/lib/prescribing";
import { getFormulary } from "@/lib/formulary";
import { PrescriptionPad } from "@/components/PrescriptionPad";
import { counsellingOptions, monitorOptions, padSteps, recordOptions, targetOptions } from "@/components/PrescriptionSteps";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
beforeEach(() => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role: "learner" }); });

const SEP = "; ";
const covering = (options: string[], keywords: string[]) => options.filter((o) => keywords.some((k) => o.toLowerCase().includes(k.toLowerCase()))).join(SEP);

describe("simplified prescription pad: the choices can satisfy the marking for every hypertension case", () => {
  it("offers counselling, record, target and monitoring choices that cover each case's rubric", () => {
    for (const c of hypertensionCases) {
      const spec = scenarioFor(c.id)!;
      const d = emptyPrescription();
      d.plan = spec.safePlans[0]!; d.drug = spec.safeDrugs[0]!; d.clinicalReason = "A reason long enough to count as reasoning.";
      d.formulation = "tablet"; d.quantity = "28 days"; d.doseVerified = true; d.dose = d.strength = d.frequency = "verify in the BNF/SPC"; d.route = "oral";
      d.checks = [...safetyChecksFor(c.id)];
      d.monitorDays = 1; d.monitoring = monitorOptions.join(SEP); d.followup = "GP practice review with a named clinician";
      d.shared = true; d.indication = `Hypertension: ${c.title}`;
      d.counselling = covering(counsellingOptions(c.id), spec.counselling);
      d.documentation = recordOptions(c.id).join(SEP);
      const r = (target: string) => markPrescription(c.id, { ...d, target }, spec.required, getFormulary("demo")).scores;
      expect(targetOptions(c.id).some((t) => r(t)["Counselling"] === 100), `${c.id}: no target/counselling choice satisfies the rubric`).toBe(true);
      const scores = r(targetOptions(c.id)[0]!);
      for (const domain of ["Dose / formulation", "Safety checks", "Monitoring", "Documentation"]) expect(scores[domain], `${c.id} · ${domain}`).toBe(100);
    }
  });
  it("shows four steps, one at a time, with no pregnancy items for a male patient", async () => {
    const c = hypertensionCases.find((x) => x.id === "step-two")!;
    render(<AppProvider><PrescriptionPad c={c} /></AppProvider>);
    expect(await screen.findByRole("heading", { name: "Your prescribing plan" })).toBeVisible();
    expect(padSteps).toHaveLength(4);
    expect(screen.getByRole("heading", { name: "1. What is your plan?" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: /What have you checked/ })).toBeNull();
    expect(screen.queryByRole("option", { name: "labetalol" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Next: Safety checks/ }));
    expect(screen.getByRole("heading", { name: /What have you checked/ })).toBeVisible();
    expect(screen.queryByText("Pregnancy")).toBeNull();
    expect(screen.getAllByRole("checkbox")).toHaveLength(9);
    fireEvent.click(screen.getByRole("button", { name: /Next: Follow-up/ }));
    expect(screen.queryByRole("option", { name: "Urgent obstetric assessment" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Next: Counsel and record/ }));
    expect(screen.getByRole("button", { name: /Submit plan/ })).toBeVisible();
  });
});
