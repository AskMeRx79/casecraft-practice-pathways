import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Gem as GemIcon, HardDriveDownload, Trash2, BookOpen, ScrollText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { gems, type Gem } from "@/lib/gems";
import { specialties, specialtyOf, specialtyOfGem } from "@/lib/specialties";
import { evidenceSources, modulePacks, type EvidenceSource } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, KindChip, OfflineChip, PageHeader, Panel, StatusChip, fmtDate } from "@/components/kit";
import { SourceDetail } from "@/components/EvidenceDrawer";
import { Button } from "@/components/ui/button";
import { OfflineDownload } from "@/components/OfflineDownload";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { isDraftTopic, itemIsDraft, topicVisible, visibleItems } from "@/lib/topics";
import { lipidResources } from "@/lib/lipid-resources";
import { DraftBadge } from "@/components/Topics";
import { ResourceCard } from "@/components/AcademyResources";
import { GuidelineLibrary } from "@/components/GuidelineLibrary";

export const Route = createFileRoute("/library")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Library – Flexylen PracticeLab" },
    { name: "description", content: "Evidence sources, offline module packs and your learning audit trail." },
    { property: "og:title", content: "Library – Flexylen PracticeLab" },
    { property: "og:description", content: "NICE, BNF, SPS, MHRA, emc and Flexylen quick references." },
  ] }),
  component: LibraryPage,
});

/** Gems grouped under the specialty whose topic card lists them, in registry order; anything unlisted last. */
function gemGroups(list: Gem[]) {
  const groups = specialties.map((sp) => ({ name: sp.name, items: list.filter((g) => specialtyOfGem(g.id)?.id === sp.id) }));
  groups.push({ name: "Other", items: list.filter((g) => !specialtyOfGem(g.id)) });
  return groups.filter((g) => g.items.length > 0);
}

function LibraryPage() {
  const { state, update, online } = useApp();
  const [active, setActive] = useState<EvidenceSource | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <div>
      <PageHeader eyebrow="Library" title="Evidence & downloads" intro="Evidence sources and monographs · hypertension module includes all six drug references." />
       <div className="mb-5 flex flex-wrap gap-3"><Button asChild><Link to="/practicelab/hypertension">Hypertension Prescribing Academy</Link></Button><Button asChild variant="outline"><Link to="/academy/evidence">Curated evidence & journals</Link></Button><Button asChild variant="outline"><Link to="/academy/journal-club">Journal Club</Link></Button><Button asChild variant="outline"><Link to="/monographs"><BookOpen /> Drug Monographs</Link></Button></div>
      <Panel title="Quick Gems · one-page crib sheets" icon={GemIcon} color="blue" className="mb-5">
        <div className="space-y-5">{gemGroups(visibleItems(gems, state.role)).map(({ name, items }) => (
          <section key={name} aria-labelledby={`gems-${name}`}>
            <h3 id={`gems-${name}`} className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{name}</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((g) => (
              <Link key={g.id} to="/gems/$gemId" params={{ gemId: g.id }} className="rounded-xl border bg-card p-4 hover:border-primary focus-visible:ring-2 focus-visible:ring-ring">
                <p className="font-bold text-navy">{g.title}</p><p className="text-sm text-muted-foreground">{g.subtitle}</p>
                <p className="mt-2 text-xs font-semibold text-primary">{g.minutes}-min visual · printable</p>
                {itemIsDraft(g) && <DraftBadge className="mt-2" />}
              </Link>))}</div>
          </section>))}</div>
      </Panel>
      <GuidelineLibrary />
      {topicVisible("lipids", state.role) && (
        <Panel title="Go deeper · Lipids" icon={BookOpen} color="blue" className="mb-5">
          <div className="mb-3 flex flex-wrap items-center gap-2"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{specialtyOf("lipids").name}</p>{isDraftTopic("lipids") && <><DraftBadge /><p className="text-xs text-muted-foreground">Educator view only until clinical sign-off.</p></>}<p className="text-xs text-muted-foreground">Links to primary sources; summaries in our own words.</p></div>
          <div className="grid gap-5 lg:grid-cols-2">{lipidResources.map((r) => <ResourceCard key={r.id} resource={r} />)}</div>
        </Panel>
      )}
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Panel title="Evidence sources" icon={BookOpen}>
          <ul className="divide-y">
            {evidenceSources.map((s) => (
              <li key={s.id}><button onClick={() => { setActive(s); update((st) => ({ ...st, sourcesOpened: [...st.sourcesOpened, { id: s.id, at: new Date().toISOString() }] }), { type: "evidence_opened", detail: `${s.publisher}: ${s.title} (Library)` }); }} className="w-full py-3 text-left hover:bg-muted/50">
                <div className="flex flex-wrap items-center gap-1.5"><Chip tone="primary">{s.publisher}</Chip><KindChip source={s} /><StatusChip status={s.status} /><OfflineChip available={s.offline} /></div>
                <p className="mt-1 font-semibold text-navy">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.version} · last reviewed {s.lastReviewed}</p>
              </button></li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-5">
          <Panel title="Offline module packs" icon={HardDriveDownload}>
            <ul className="space-y-3">{modulePacks.map((p) => { const d = state.downloads[p.id]; const soon = p.id !== "pack-htn"; return (
              <li key={p.id} className="rounded-xl border p-3">
                <p className="font-semibold text-navy">{p.title}</p><p className="text-xs text-muted-foreground">{p.contents} · {p.sizeMb} MB</p>
                <div className="mt-2 flex items-center gap-2">
                  {d ? <><Chip tone="ok">Downloaded {fmtDate(d)}</Chip><Button variant="ghost" size="icon" aria-label="Remove download" onClick={() => update((s) => { const n = { ...s.downloads }; delete n[p.id]; return { ...s, downloads: n }; }, { type: "download_removed", detail: p.title })}><Trash2 /></Button></>
                    : soon ? <Chip>Coming soon</Chip> : <OfflineDownload id={p.id} />}
                </div>
              </li>); })}</ul>
          </Panel>
          <Panel title="Audit trail" icon={ScrollText}>
            {state.events.length === 0 ? <p className="text-sm text-muted-foreground">Actions you take are logged here and synced.</p> : (
              <ul className="max-h-80 space-y-1.5 overflow-y-auto text-xs">{state.events.slice(0, 40).map((e) => (
                <li key={e.id} className="flex items-start gap-2"><span className={`mt-1 size-2 shrink-0 rounded-full ${e.synced ? "bg-primary" : "bg-warning"}`} /><span className="flex-1"><strong className="text-navy">{e.type.replace(/_/g, " ")}</strong> · {e.detail}<span className="block text-muted-foreground">{fmtDate(e.at)} · {e.synced ? "synced" : "queued"}</span></span></li>
              ))}</ul>
            )}
          </Panel>
        </div>
      </div>
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto"><DialogTitle className="sr-only">{active?.title}</DialogTitle>{active && <SourceDetail source={active} />}</DialogContent>
      </Dialog>
    </div>
  );
}
