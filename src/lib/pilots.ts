// Educator-only UX design pilots (DRAFT — pending clinical review). Registered once here; the index
// page, Profile → Educator & demo settings and the route gate all read this list. Learners (the
// default role) never see or reach a pilot. Pilots never change live content or clinical gates.
import type { RoleId } from "./data";
import { isEducatorView } from "./topics";

export type PilotId = "dose-chooser" | "pathway-navigator" | "gem-plus";
export interface Pilot { id: PilotId; title: string; path: `/pilots/${PilotId}`; summary: string }

export const DESIGN_PILOT = "Design pilot";

export const pilots: Pilot[] = [
  { id: "dose-chooser", title: "Statin dose chooser", path: "/pilots/dose-chooser", summary: "Intensity guide with BNF-linked drug chips, then practise choosing intensity → drug → dose." },
  { id: "pathway-navigator", title: "Pathway navigator", path: "/pilots/pathway-navigator", summary: "The lipid pathway as an interactive flowchart: one question at a time with a map of where you are." },
  { id: "gem-plus", title: "Gem plus", path: "/pilots/gem-plus", summary: "The current Lipids Gem with a Drugs & doses card and an official visuals strip." },
];

export const getPilot = (id: PilotId) => pilots.find((p) => p.id === id)!;

/** Pilots are shown only in the educator view. */
export const pilotsVisible = (role: RoleId) => isEducatorView(role);
