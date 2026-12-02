import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { CLINIC_SCENE_RELEASE, clinicSceneFor, clinicScenes, clock } from "@/lib/clinic-scene";
import { CaseRunner } from "@/components/CaseRunner";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
beforeEach(() => { h.saved = undefined; });
const foundation = hypertensionCases.find((c) => c.id === "foundation")!;

describe("clinic atmosphere pilot (draft)", () => {
  it("is a draft pilot on case 1 only, for the educator view", () => {
    expect(CLINIC_SCENE_RELEASE.status).toBe("draft");
    expect(Object.keys(clinicScenes)).toEqual(["foundation"]);
    expect(clinicSceneFor("foundation", false)).toBeUndefined();
    expect(clinicSceneFor("foundation", true)).toBe(clinicScenes["foundation"]);
    expect(clinicSceneFor("intermediate", true)).toBeUndefined();
    expect(clock(134)).toBe("02:14");
  });
  it("learners keep the standard layout", async () => {
    asRole("learner");
    const r = render(<AppProvider><CaseRunner c={foundation} /></AppProvider>);
    await screen.findByRole("heading", { name: foundation.title });
    expect(r.container.querySelector("[data-clinic-scene]")).toBeNull();
    expect(screen.getByRole("heading", { name: "Known at the start" })).toBeVisible();
  });
  it("on case 1 the educator view now opens the clinic visit (appointment, record, call the patient in), which replaces the earlier scene", async () => {
    asRole("supervisor");
    const r = render(<AppProvider><CaseRunner c={foundation} /></AppProvider>);
    await screen.findByRole("heading", { name: foundation.title });
    expect(r.container.querySelector("[data-appointment]")!.textContent).toMatch(/09:40.*New raised blood pressure/);
    expect(screen.getByRole("button", { name: "Call the patient in" })).toBeVisible();
  });
});
