import { createFileRoute, notFound } from "@tanstack/react-router";
import { getLipidCase } from "@/lib/lipid-cases";
import { CaseRunner } from "@/components/CaseRunner";
import { TopicGate } from "@/components/Topics";

// Draft topic: case data is bundled, but the page renders only in the educator view until Lipids is live.
export const Route = createFileRoute("/practicelab/lipids/$caseId")({
  loader: ({ params }) => { const c = getLipidCase(params.caseId); if (!c) throw notFound(); return c; },
  head: () => ({ meta: [{ title: "Lipids case – Flexylen PracticeLab" }, { name: "description", content: "Fictional lipid-management consultation." }, { name: "robots", content: "noindex" }] }),
  component: CasePage,
});
function CasePage() { const c = Route.useLoaderData(); return <TopicGate topic="lipids"><CaseRunner key={c.id} c={c} /></TopicGate>; }
