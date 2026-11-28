import { createFileRoute } from "@tanstack/react-router";
import { Academy } from "@/components/Academy";
import { TopicGate } from "@/components/Topics";

// Lipids is a draft topic: the gate shows it only in the educator view until the topic status is "live".
export const Route = createFileRoute("/practicelab/lipids/")({
  head: () => ({ meta: [{ title: "Lipids – Flexylen PracticeLab" }, { name: "description", content: "Fictional lipid-management consultations for UK primary care learners." }, { name: "robots", content: "noindex" }] }),
  component: () => <TopicGate topic="lipids"><Academy topic="lipids" /></TopicGate>,
});
