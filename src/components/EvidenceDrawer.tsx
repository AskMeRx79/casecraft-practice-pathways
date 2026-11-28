import { useState } from "react";
import { BookOpen, ChevronLeft, Eye, Pill } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { evidenceSources, type EvidenceSource } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, KindChip, OfflineChip, StatusChip, fmtDate } from "./kit";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { MonographSheet } from "./MonographSheet";
import { EvidenceCard } from "./GlossCard";
import { academyResources, guidelineContext } from "@/lib/academy-resources";
import { monographIllustrations } from "@/lib/monograph-illustrations";
import { ResourceCard } from "./AcademyResources";
import { lipidResources } from "@/lib/lipid-resources";
import { getTopic, type TopicId } from "@/lib/topics";

export function SourceDetail({ source, context }: { source: EvidenceSource; context?: string }) {
  const { online } = useApp();
  const blocked = !online && !source.offline;
  return (
    <div className="space-y-3 fade-up">
      <div className="flex flex-wrap gap-1.5"><Chip tone="primary">{source.publisher}</Chip><KindChip source={source} /><StatusChip status={source.status} /><OfflineChip available={source.offline} /></div>
      <h3 className="text-lg font-bold">{source.title}</h3>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-muted p-2"><dt className="text-muted-foreground">Version / date</dt><dd className="font-semibold">{source.version}</dd></div>
        <div className="rounded-lg bg-muted p-2"><dt className="text-muted-foreground">Last reviewed</dt><dd className="font-semibold">{source.lastReviewed}</dd></div>
      </dl>
      {blocked ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive">Current evidence lookup is online only. This source isn't in your downloaded pack — reconnect to view it.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{source.summary}</p>
          <ul className="space-y-2">
            {source.keyPoints.map((k) => <li key={k} className="rounded-lg border-l-4 border-primary bg-primary-soft/50 p-2.5 text-sm">{k}</li>)}
          </ul>
          {source.status === "archived" && <p className="text-xs font-semibold text-destructive">Archived content — retained for audit only. Do not use in practice.</p>}
        </>
      )}
      {source.url&&<Button asChild variant="outline"><a href={source.url} target="_blank" rel="noopener noreferrer">Verified source destination</a></Button>}<p className="text-xs text-muted-foreground">Prototype summaries require educator clinical review; legacy references without links are unverified placeholders.</p>
      {context && <p className="text-xs text-muted-foreground">Opening recorded for: {context}</p>}
    </div>
  );
}

export function EvidenceDrawer({ open, onOpenChange, highlight = [], context, drugs = ["ramipril"], topic = "hypertension", caseId }: { open: boolean; onOpenChange: (o: boolean) => void; highlight?: string[]; context?: string; drugs?: string[]; topic?: TopicId; caseId?: string }) {
  const { state, update } = useApp();
  const [active, setActive] = useState<EvidenceSource | null>(null);
  const [drug, setDrug] = useState<string | null>(null);
  const list = [...evidenceSources].filter((s) => s.status !== "archived").sort((a, b) => Number(highlight.includes(b.id)) - Number(highlight.includes(a.id)));
  const openSource = (s: EvidenceSource) => {
    setActive(s);
    update((st) => ({ ...st, sourcesOpened: [...st.sourcesOpened, { id: s.id, at: new Date().toISOString() }] }), { type: "evidence_opened", detail: `${s.publisher}: ${s.title}${context ? ` (${context})` : ""}` });
  };
  return (
    <><Sheet open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setActive(null); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-display text-navy"><BookOpen className="size-5 text-primary" /> Evidence drawer</SheetTitle>
          <SheetDescription>Sources most relevant to this step appear first. Each opening is recorded in your learning log.</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">{topic !== "hypertension" ? <><p className="mb-4 text-xs text-muted-foreground">{getTopic(topic).guidelineContext}</p><div className="space-y-4">{lipidResources.filter(r=>!caseId||r.cases.includes(caseId)).map(r=><ResourceCard key={r.id} resource={r}/>)}</div></> : <><p className="mb-4 text-xs text-muted-foreground">{guidelineContext}</p><div className="mb-4 space-y-4">{academyResources.filter(r=>highlight.includes(r.id)||r.cases.some(id=>context&&context===({"pregnancy-26":"26 Weeks: BP and Maternal Red Flags","supply-shortage":"Preferred Product, No National Supply","carehome-dysphagia":"Dysphagia: Can We Crush This?"} as Record<string,string>)[id])).slice(0,5).map(r=><ResourceCard key={r.id} resource={r}/>)}</div>
          <div className="mb-4 flex flex-wrap gap-2">{drugs.map(id => <Button key={id} variant="outline" size="sm" className="h-auto whitespace-normal py-2" onClick={() => setDrug(id)}>{monographIllustrations[id]?<img src={monographIllustrations[id].src} alt="" width={60} height={40} loading="lazy" className="h-10 w-15 shrink-0 rounded object-contain"/>:<Pill />} {id} monograph</Button>)}</div>
          {active ? (
            <>
              <Button variant="ghost" size="sm" className="mb-2 -ml-2" onClick={() => setActive(null)}><ChevronLeft /> All sources</Button>
              <SourceDetail source={active} context={context} />
            </>
          ) : (
            <ul className="space-y-2">
              {list.map((s) => {
                const opened = state.sourcesOpened.filter((o) => o.id === s.id);
                return (
                  <li key={s.id}>
                    <EvidenceCard className="p-0"><Button variant="ghost" onClick={() => openSource(s)} className={cn("block h-auto w-full whitespace-normal rounded-xl p-3 text-left hover:border-primary", highlight.includes(s.id) && "border-primary/50 bg-primary-soft/40")}>
                      <div className="flex flex-wrap items-center gap-1.5"><Chip tone="primary">{s.publisher}</Chip><KindChip source={s} />{highlight.includes(s.id) && <Chip tone="navy">Relevant now</Chip>}</div>
                      <p className="mt-1.5 text-sm font-semibold text-navy">{s.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{s.version}</span><OfflineChip available={s.offline} />
                        {opened.length > 0 && <span className="flex items-center gap-1"><Eye className="size-3" /> opened {fmtDate(opened[opened.length - 1].at)}</span>}
                      </div>
                    </Button></EvidenceCard>
                  </li>
                );
              })}
            </ul>
          )}</>}
        </div>
      </SheetContent>
    </Sheet><MonographSheet id={drug} onClose={() => setDrug(null)} /></>
  );
}
