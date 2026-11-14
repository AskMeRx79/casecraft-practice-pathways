import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { HardDriveDownload, Trash2, BookOpen, ScrollText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { evidenceSources, modulePacks, type EvidenceSource } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, KindChip, OfflineChip, PageHeader, Panel, StatusChip, fmtDate } from "@/components/kit";
import { SourceDetail } from "@/components/EvidenceDrawer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/library")({
  head: () => ({ meta: [
    { title: "Library – Flexylen PracticeLab" },
    { name: "description", content: "Evidence sources, offline module packs and your learning audit trail." },
    { property: "og:title", content: "Library – Flexylen PracticeLab" },
    { property: "og:description", content: "NICE, BNF, SPS, MHRA, emc and Flexylen quick references." },
  ] }),
  component: LibraryPage,
});

function LibraryPage() {
  const { state, update, online } = useApp();
  const [active, setActive] = useState<EvidenceSource | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const download = (id: string, title: string) => {
    if (!online) { toast.error("Downloads need a connection."); return; }
    setBusy(id);
    setTimeout(() => { update((s) => ({ ...s, downloads: { ...s.downloads, [id]: new Date().toISOString() } }), { type: "download", detail: title }); setBusy(null); toast.success(`${title} saved for offline use`); }, 1400);
  };
  return (
    <div>
      <PageHeader eyebrow="Library" title="Evidence & downloads" intro="Every source shows its version, last review date and content status." />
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
                    : <Button size="sm" disabled={soon || busy === p.id} onClick={() => download(p.id, p.title)}>{busy === p.id ? <><Loader2 className="animate-spin" /> Downloading…</> : soon ? "Coming soon" : "Download"}</Button>}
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
