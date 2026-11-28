import { createFileRoute } from "@tanstack/react-router";
import { TopicGate } from "@/components/Topics";
import { HelpMeDecide } from "@/components/lipids/HelpMeDecide";

// Lipids "Help me decide" pathway navigator. Draft with the Lipids topic: the gate shows it only in the
// educator view until the topic status is "live" (learners get the not-available message).
export const Route = createFileRoute("/practicelab/lipids/help-me-decide")({
  head: () => ({ meta: [{ title: "Help me decide – Lipids – Flexylen PracticeLab" }, { name: "description", content: "The lipid pathway one decision at a time." }, { name: "robots", content: "noindex" }] }),
  component: () => <TopicGate topic="lipids"><HelpMeDecide /></TopicGate>,
});
