import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getGem } from "@/lib/gems";
import { GemSheet } from "@/components/GemSheet";
import { useApp } from "@/lib/store";
import { itemIsDraft, itemVisible } from "@/lib/topics";

export const Route = createFileRoute("/gems/$gemId")({
  loader: ({ params }) => { const gem = getGem(params.gemId); if (!gem) throw notFound(); return gem; },
  // Draft-topic Gems keep a generic title so nothing about them shows outside the educator view.
  head: ({ loaderData: data }) => { const loaderData = data && itemIsDraft(data) ? undefined : data; return { meta: [
    { title: `${loaderData?.title ?? "Quick Gem"} – one-page Quick Gem | Flexylen` },
    { name: "description", content: `${loaderData?.subtitle ?? "Visual crib sheet"} for clinicians.` },
    { property: "og:title", content: `${loaderData?.title ?? "Quick Gem"} – Flexylen Quick Gem` },
    { property: "og:description", content: "A visual one-page crib sheet to use during a consultation." },
    { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" },
  ] }; },
  notFoundComponent: () => <p className="p-6">Quick Gem not found. <Link to="/library" className="text-primary underline">Back to Library</Link></p>,
  component: GemPage,
});

function GemPage() {
  const g = Route.useLoaderData();
  const { state, ready } = useApp();
  // Draft-topic Gems render only in the educator view; learners see the normal not-found message.
  if (itemIsDraft(g)) {
    if (!ready) return <p className="p-6 text-muted-foreground">Loading…</p>;
    if (!itemVisible(g, state.role)) return <p className="p-6">Quick Gem not found. <Link to="/library" className="text-primary underline">Back to Library</Link></p>;
  }
  // The role also gates individual draft cards (e.g. the Lipids "Drugs & doses" card) inside a released Gem.
  return <GemSheet g={g} role={state.role} />;
}
