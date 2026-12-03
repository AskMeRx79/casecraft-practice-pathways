import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hypertensionCases } from "@/lib/data";
import { decisionTeaching, hypertensionStage, initiationFacts } from "@/lib/decision-teaching";
import { emptyCaseProgress, retryCaseDecision, AppProvider } from "@/lib/store";
import { emptyPrescription, markPrescription, scenarioFor, safetyChecks } from "@/lib/prescribing";
import { formularies } from "@/lib/formulary";
import { prescribingCorrections } from "@/lib/prescribing-teaching";
import { CaseRunner } from "@/components/CaseRunner";
import { PrescribingDebrief } from "@/components/PrescribingDebrief";
vi.mock("@/lib/idb", () => ({ idbGet: vi.fn().mockResolvedValue(undefined), idbSet: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a> }));
vi.mock("@/components/EvidenceDrawer", () => ({ EvidenceDrawer: () => null }));
vi.mock("@/components/AdvisorLadder", () => ({ AdvisorLadder: () => null }));
vi.mock("@/components/OfflineDownload", () => ({ OfflineDownload: () => null }));
// Hypertension cases now open as clinic visits. This file tests the plain case flow, which cases without a clinic
// visit still use, so case 1 is shown here without its clinic visit, prescription page or scene.
vi.mock("@/lib/assessment-pilot", async (orig) => ({ ...(await orig<typeof import("@/lib/assessment-pilot")>()), assessmentPilotFor: () => undefined }));
vi.mock("@/lib/clinic-scene", async (orig) => ({ ...(await orig<typeof import("@/lib/clinic-scene")>()), clinicSceneFor: () => undefined }));
vi.mock("@/lib/medicine-catalogue", async (orig) => ({ ...(await orig<typeof import("@/lib/medicine-catalogue")>()), rxPageFor: () => false }));
afterEach(cleanup);
const foundation = hypertensionCases[0];
describe("Initiation teaching rules", () => {
  it("keeps ABPM 146/92 with clinic 154/96 in stage 1", () => {
    expect(hypertensionStage([154, 96], [146, 92])).toBe(1);
    expect(initiationFacts.foundation).toEqual({ age: 48, clinic: [154, 96], abpm: [146, 92], risk: 12 });
  });
  it("classifies clinic 164/100 and ABPM 156/96 as stage 2 at age 58", () => {
    expect(hypertensionStage([164, 100], [156, 96])).toBe(2);
    expect(initiationFacts.firstPrescription.age).toBe(58);
  });
  it.each(["f1", "f2"])("assigns wrong/correct/acceptable status in %s", id => {
    const d = foundation.decisions.find(d => d.id === id);
    if (!d) throw new Error("Missing decision");
    expect(d.options.map(o => decisionTeaching("foundation", d, o).status)).toEqual(["Appropriate", "Unsafe", "Needs improvement"]);
    for (const o of d.options) {
      const t = decisionTeaching("foundation", d, o);
      expect(t.steps).toHaveLength(5);
      expect(t.alternatives.map(a => a.choice)).toEqual(d.options.filter(a => a.id !== o.id).map(a => a.text));
    }
  });
  it("retains findings, notes and immutable records on retry without a false completed status", () => {
    const p = { ...emptyCaseProgress(), revealed: ["confirm", "baseline"], notes: "My reasoning", decisions: { f1: "b", f2: "a" }, completedAt: "2026-11-15", decisionRecords: [{ decisionId: "f1", optionId: "b", sought: ["confirm"], at: "2026-11-15" }] };
    const retried = retryCaseDecision(p, "f1");
    expect(retried.decisions).toEqual({ f2: "a" }); expect(retried.completedAt).toBeUndefined();
    expect(retried.revealed).toEqual(p.revealed); expect(retried.notes).toBe("My reasoning"); expect(retried.decisionRecords).toEqual(p.decisionRecords); expect(p.decisions.f1).toBe("b");
  });
});
describe("Committed learner journey", () => {
  it("reveals structured teaching only after commitment and allows safe recommit", async () => {
    render(<AppProvider><CaseRunner c={foundation}/></AppProvider>);
    await screen.findByRole("heading", { name: foundation.title });
    expect(screen.queryByRole("heading", { name: "Your decision / Feedback" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Observations" }));
    fireEvent.click(screen.getByRole("button", { name: "Check measurement technique and arrange ABPM" }));
    fireEvent.click(screen.getByRole("radio", { name: "Start treatment solely from the clinic BP" }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect(await screen.findByRole("heading", { name: "Unsafe choice" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "A better answer" })).toBeVisible();
    expect(screen.queryByRole("tab", { name: "Observations" })).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("heading", { name: "Why" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Next clinical actions" })).not.toBeVisible();
    fireEvent.click(screen.getByText(/^More detail/));
    for (const name of ["Next clinical actions", "Why the other options are less suitable", "Evidence"]) expect(screen.getByRole("heading", { name })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByText("Safe training completion", { exact: true })).toBeNull();
    expect(screen.getByRole("button", { name: "Check measurement technique and arrange ABPM" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "Arrange ABPM; use structured HBPM if unsuitable" }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect(await screen.findByRole("heading", { name: "Good choice" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "A better answer" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.click(screen.getByRole("tab", { name: "Results" }));
    fireEvent.click(screen.getByRole("button", { name: "Request baseline tests and cardiovascular risk" }));
    fireEvent.click(screen.getByRole("tab", { name: "Lifestyle" }));
    fireEvent.click(screen.getByRole("button", { name: "Discuss salt, activity, alcohol and smoking" }));
    fireEvent.click(screen.getByRole("radio", { name: "Seek a further shared discussion before choosing a medicine" }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect(await screen.findByRole("heading", { name: "Nearly: this could be safer" })).toBeVisible();
    expect(screen.queryByText("Safe training completion", { exact: true })).toBeNull();
  });
});
function safeDraft() {
  return { ...emptyPrescription(), plan: "initiate", drug: "amlodipine", indication: "Confirmed stage 2 hypertension", clinicalReason: "Shared treatment after baseline eligibility review", strength: "verify SmPC", dose: "verify SmPC with educator", frequency: "verify SmPC", formulation: "licensed tablet", quantity: "verify duration", shared: true, checks: [...safetyChecks], doseVerified: true, monitorDays: 28, monitoring: "BP and side effects", followup: "Named clinician to review BP and symptoms", target: "<140/90 clinic", counselling: "adherence and dizziness, urgent symptoms discussed", documentation: "BP confirmed, shared treatment discussion and follow-up documented", referral: "planned" };
}
describe("First prescription correction rules", () => {
  it("assigns safe, unsafe and acceptable verification decision statuses", () => {
    const c = hypertensionCases.find(c => c.id === "first-prescription"); if (!c) throw new Error("Missing case");
    expect(c.decisions[0].options.map(o => decisionTeaching(c.id, c.decisions[0], o).status)).toEqual(["Appropriate", "Unsafe", "Needs improvement"]);
  });
  it("passes only the complete source-conditional safe training plan", () => {
    const result = markPrescription("first-prescription", safeDraft(), scenarioFor("first-prescription")?.required ?? [], formularies[0]);
    expect(result.passed).toBe(true); expect(result.critical).toEqual([]);
  });
  it("identifies the exact missing allergy check and never passes a high-scoring unsafe retry", () => {
    const d = safeDraft(); d.checks = d.checks.filter(x => x !== "allergy");
    const result = markPrescription("first-prescription", d, scenarioFor("first-prescription")?.required ?? [], formularies[0]);
    expect(result.passed).toBe(false); expect(result.pct).toBeGreaterThan(80);
    const corrections = prescribingCorrections({ caseId: "first-prescription", at: "now", draft: d, sought: scenarioFor("first-prescription")?.required ?? [], result });
    expect(corrections.find(c => c.domain === "Safety checks")?.fields).toEqual(["Safety check: allergy"]);
    expect(corrections.find(c => c.domain === "Safety checks")?.critical).toBe(true);
  });
  it("requires remediation for an otherwise acceptable plan missing shared discussion", () => {
    const d = safeDraft(); d.shared = false;
    const result = markPrescription("first-prescription", d, scenarioFor("first-prescription")?.required ?? [], formularies[0]);
    expect(result.passed).toBe(false); expect(result.critical).toEqual([]);
    expect(prescribingCorrections({ caseId: "first-prescription", at: "now", draft: d, sought: [], result }).find(c => c.domain === "Counselling")?.fields).toContain("Shared decision checkbox");
  });
  it("shows structured corrections and a separate draft retry, without editing the submitted attempt", async () => {
    const d = emptyPrescription(), sought: string[] = [], result = markPrescription("first-prescription", d, sought, formularies[0]);
    const retry = vi.fn(); render(<PrescribingDebrief attempt={{ caseId: "first-prescription", at: "now", draft: d, sought, result }} number={1} onRetry={retry}/>);
    expect(screen.getByRole("heading", { name: "REVIEW REQUIRED" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "OVERALL PRESCRIPTION: NEEDS CORRECTIONS" })).toBeVisible();
    fireEvent.click(screen.getByText(/^Other prescription checks/));
    for (const name of ["Critical safety issues", "What to change in your draft", "Next attempt checklist"]) expect(screen.getByRole("heading", { name })).toBeVisible();
    expect(screen.getByText("Corrected exemplar PLAN — not a prescription")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again — revise draft" })); await waitFor(() => expect(retry).toHaveBeenCalledOnce()); expect(d.drug).toBe("none"); expect(result.passed).toBe(false);
  });
});