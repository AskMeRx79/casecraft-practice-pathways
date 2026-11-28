import { createFileRoute, redirect } from "@tanstack/react-router";

// The academy case list and PracticeLab are the same list; keep one URL for it.
export const Route = createFileRoute("/academy/")({
  beforeLoad: () => {
    throw redirect({ to: "/practicelab", replace: true });
  },
});
