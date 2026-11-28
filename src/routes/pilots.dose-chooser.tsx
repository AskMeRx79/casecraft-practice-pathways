import { createFileRoute } from "@tanstack/react-router";
import { PilotGate } from "@/components/pilots/PilotKit";
import { DoseChooserPilot } from "@/components/pilots/DoseChooser";

// Educator-only design pilot (draft); learners get the not-available message.
export const Route = createFileRoute("/pilots/dose-chooser")({
  head: () => ({ meta: [{ title: "Statin dose chooser (design pilot) – Flexylen PracticeLab" }, { name: "description", content: "Educator-only lipid design pilot." }, { name: "robots", content: "noindex" }] }),
  component: () => <PilotGate><DoseChooserPilot /></PilotGate>,
});
