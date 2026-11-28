import { createFileRoute } from "@tanstack/react-router";
import { PilotGate } from "@/components/pilots/PilotKit";
import { PathwayNavigatorPilot } from "@/components/pilots/PathwayNavigator";

// Educator-only design pilot (draft); learners get the not-available message.
export const Route = createFileRoute("/pilots/pathway-navigator")({
  head: () => ({ meta: [{ title: "Pathway navigator (design pilot) – Flexylen PracticeLab" }, { name: "description", content: "Educator-only lipid design pilot." }, { name: "robots", content: "noindex" }] }),
  component: () => <PilotGate><PathwayNavigatorPilot /></PilotGate>,
});
