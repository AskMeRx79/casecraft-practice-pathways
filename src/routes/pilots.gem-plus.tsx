import { createFileRoute } from "@tanstack/react-router";
import { PilotGate } from "@/components/pilots/PilotKit";
import { GemPlusPilot } from "@/components/pilots/GemPlus";

// Educator-only design pilot (draft); learners get the not-available message.
export const Route = createFileRoute("/pilots/gem-plus")({
  head: () => ({ meta: [{ title: "Gem plus (design pilot) – Flexylen PracticeLab" }, { name: "description", content: "Educator-only lipid design pilot." }, { name: "robots", content: "noindex" }] }),
  component: () => <PilotGate><GemPlusPilot /></PilotGate>,
});
