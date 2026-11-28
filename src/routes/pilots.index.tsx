import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Gem, Pill } from "lucide-react";
import { pilots, type PilotId } from "@/lib/pilots";
import { PageHeader, Pictogram } from "@/components/kit";
import { GlossCard } from "@/components/GlossCard";
import { PilotBadges, PilotGate, focusRing } from "@/components/pilots/PilotKit";
import { cn } from "@/lib/utils";

// Educator-only index of the lipid UX design pilots (learners see the not-available message).
export const Route = createFileRoute("/pilots/")({
  head: () => ({ meta: [{ title: "Design pilots – Flexylen PracticeLab" }, { name: "description", content: "Educator-only design pilots." }, { name: "robots", content: "noindex" }] }),
  component: PilotIndex,
});

const icons: Record<PilotId, typeof Pill> = { "dose-chooser": Pill, "pathway-navigator": Compass, "gem-plus": Gem };

function PilotIndex() {
  return (
    <PilotGate>
      <PageHeader eyebrow="Educator · Design pilots" title="Lipid UX design pilots" intro="Three ways to help learners choose lipid drugs and doses. Compare them side by side; none is live for learners." />
      <ul className="grid gap-4 md:grid-cols-3" aria-label="Design pilots">
        {pilots.map((p, i) => (
          <li key={p.id} className="flex">
            <Link to={p.path} data-pilot-link={p.id} className={cn("flex w-full rounded-2xl", focusRing)}>
              <GlossCard color={(["blue", "gold", "emerald"] as const)[i]} className="flex w-full flex-col">
                <div className="flex items-start gap-3">
                  <Pictogram icon={icons[p.id]} tone={i === 1 ? "gold" : i === 2 ? "emerald" : "primary"} />
                  <div className="min-w-0"><p className="text-xs font-bold uppercase text-muted-foreground">Pilot {i + 1}</p><h2 className="text-xl font-extrabold text-navy">{p.title}</h2></div>
                </div>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{p.summary}</p>
                <PilotBadges className="mt-3" />
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">Open pilot<ArrowRight className="size-4" aria-hidden /></p>
              </GlossCard>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-muted-foreground">All three use the shared lipid drug data (src/lib/lipid-drugs.ts). Every band, dose and link is pending clinical verification.</p>
    </PilotGate>
  );
}
