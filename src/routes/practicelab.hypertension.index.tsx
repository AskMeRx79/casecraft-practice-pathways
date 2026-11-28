import { createFileRoute } from "@tanstack/react-router";
import { Academy } from "@/components/Academy";

// Hypertension case list (Cases › Cardiovascular › Hypertension); case pages stay at /practicelab/hypertension/$caseId.
export const Route = createFileRoute("/practicelab/hypertension/")({
  head: () => ({ meta: [{ title: "Hypertension Prescribing Academy – Flexylen PracticeLab" }, { name: "description", content: "A guided pathway of fictional hypertension consultations, optional same-BP comparisons and simulated prescribing for UK primary care learners." }, { property: "og:title", content: "Hypertension Prescribing Academy – Flexylen" }, { property: "og:description", content: "Assess, prescribe, monitor, escalate and reflect with case-specific safety feedback." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <Academy topic="hypertension" />,
});
