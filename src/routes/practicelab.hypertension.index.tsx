import { createFileRoute, redirect } from "@tanstack/react-router";

// The single case list lives at /practicelab; individual cases stay at /practicelab/hypertension/$caseId.
export const Route = createFileRoute("/practicelab/hypertension/")({
  beforeLoad: () => {
    throw redirect({ to: "/practicelab", replace: true });
  },
});
