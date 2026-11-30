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
  it("educators see the consulting room: clinic bar, timer, patient banner, opening words and record summary", async () => {
    asRole("supervisor");
    const r = render(<AppProvider><CaseRunner c={foundation} /></AppProvider>);
    await screen.findByRole("heading", { name: foundation.title });
    const scene = r.container.querySelector("[data-clinic-scene]") as HTMLElement;
    expect(scene).not.toBeNull();
    expect(scene.textContent).toContain("Tuesday morning clinic · 10:20");
    expect(scene.textContent).toContain("Consulting room 3");
    expect(scene.querySelector("[data-clinic-timer]")!.textContent).toContain("00:00");
    expect(scene.querySelector("[data-clinic-opening]")!.textContent).toContain(foundation.opening);
    expect(scene.textContent).toContain("Fictional patient");
    for (const f of foundation.initialFacts) expect(scene.textContent).toContain(f.value);
    expect(scene.querySelector("[data-draft-badge]")).not.toBeNull();
    expect(screen.queryByRole("heading", { name: "Known at the start" })).toBeNull();
    expect(scene.querySelectorAll("img")).toHaveLength(1);
  });
});
