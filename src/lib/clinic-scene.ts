// Clinic atmosphere (released to learners 3 December 2026): presents a case as a patient arriving in a consulting room rather than a
// form. Presentation only; no clinical content changes. Set the switch back to draft to limit it to the educator view.
import type { ReleaseSwitch } from "./topics";

/** RELEASE SWITCH for the clinic atmosphere. `{ status: "approved", on: "YYYY-MM-DD" }` shows it to learners. */
export const CLINIC_SCENE_RELEASE = { status: "approved", on: "2026-12-03" } as ReleaseSwitch;

export interface ClinicScene { session: string; time: string; room: string; slotMinutes: number; booking: string }
/** Fictional appointment details per case. Cases without an entry keep the standard layout. */
export const clinicScenes: Record<string, ClinicScene> = {
  foundation: { session: "Tuesday morning clinic", time: "10:20", room: "Consulting room 3", slotMinutes: 10, booking: "Booked by reception: “BP check, second high reading”" },
};
export const clinicSceneFor = (caseId: string, educatorView: boolean): ClinicScene | undefined =>
  CLINIC_SCENE_RELEASE.status === "approved" || educatorView ? clinicScenes[caseId] : undefined;

/** How a requested finding is presented in the clinic view, by request category. */
export const findingFrame: Partial<Record<string, string>> = {
  "Check Results": "Laboratory and test report",
  "Check Observations": "Observations recorded in clinic",
  "Check Medicines": "Medicines record",
  "Review History": "From the patient record",
  Examine: "Examination",
};
export const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
