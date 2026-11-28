import { createFileRoute, redirect } from "@tanstack/react-router";

// The old academy URL is the hypertension case list.
export const Route = createFileRoute("/academy/")({
  beforeLoad: () => {
    throw redirect({ to: "/practicelab/hypertension", replace: true });
  },
});
