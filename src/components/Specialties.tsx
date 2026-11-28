import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Compass, Gem as GemIcon, LockKeyhole } from "lucide-react";
import { useApp } from "@/lib/store";
import { caseCountLabel } from "@/lib/case-list";
import { comingSoonGems, specialties, specialtyOpen, specialtyProgress, topicGem, topicNavigator, topicOpen, topicProgress, topicShowsDraft, type Specialty, type SpecialtyTopic } from "@/lib/specialties";
import { cn } from "@/lib/utils";
import { GlossCard } from "./GlossCard";
import { Bar, Chip, PageHeader, Pictogram } from "./kit";
import { Button } from "./ui/button";
import { CasesBreadcrumb, DraftBadge, CaseLink, HelpMeDecideLink, TopicListLink } from "./Topics";

// Cases as "cards inside cards": Specialty → Topic → Lessons. Everything shown is derived from the
// specialty registry, the topic release state and the case data; nothing here changes unlock rules.

/** Wait for saved state (the role decides draft visibility) before showing role-dependent cards. */
function useReady() {
  const { ready } = useApp();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return ready && hydrated;
}

const comingSoonCls = "border-dashed opacity-80 grayscale-[0.6]";

const GemLink = ({ id, title }: { id: string; title: string }) => (
  <Link to="/gems/$gemId" params={{ gemId: id }} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
    <GemIcon className="size-4" aria-hidden /> Quick Gem: {title}
  </Link>
);

/** /practicelab — one card per specialty. */
export function SpecialtyOverview() {
  const { state } = useApp();
  const ready = useReady();
  return (
    <div>
      <PageHeader eyebrow="Cases" title="Choose a specialty" intro="Practise realistic decisions, one topic at a time. Each topic has its own cases, progress and a Quick Gem." />
      {!ready ? <p className="py-8 text-muted-foreground">Loading cases…</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Specialties">
          {specialties.map((s) => <li key={s.id} className="flex"><SpecialtyCard s={s} state={state} /></li>)}
        </ul>
      )}
      <p className="mt-6 text-xs text-muted-foreground">All patients are fictional. Portraits and scene photos are AI-generated.</p>
    </div>
  );
}

function SpecialtyCard({ s, state }: { s: Specialty; state: ReturnType<typeof useApp>["state"] }) {
  const open = specialtyOpen(s, state.role);
  const p = specialtyProgress(s, state, state.role);
  const gems = comingSoonGems(s, state.role);
  const body = (
    <>
      <div className="flex items-start gap-3">
        <Pictogram icon={s.icon} tone={s.color === "blue" ? "primary" : s.color} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold text-navy">{s.name}</h2>
          <p className="text-sm text-muted-foreground">{s.blurb}</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`${s.name} topics`}>
        {s.topics.map((t) => <li key={t.id}><Chip tone={topicOpen(t, state.role) ? "primary" : "default"}>{t.name}{!topicOpen(t, state.role) && " · soon"}</Chip></li>)}
      </ul>
      {open ? (
        <div className="mt-4">
          <p className="mb-1 flex justify-between text-xs font-semibold text-muted-foreground"><span>{p.topicsWithLessons} {p.topicsWithLessons === 1 ? "topic" : "topics"} with lessons</span><span>{p.done} of {p.core} completed safely</span></p>
          <Bar value={p.core ? (p.done / p.core) * 100 : 0} tone={p.core > 0 && p.done === p.core ? "success" : "primary"} label={`${s.name} progress`} />
          <p className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">Open {s.name}<ArrowRight className="size-4" aria-hidden /></p>
        </div>
      ) : (
        <div className="mt-4 space-y-1">
          <Chip><Clock className="size-3" aria-hidden /> Coming soon</Chip>
          {gems.map((g) => <div key={g.id}><GemLink id={g.id} title={g.title} /></div>)}
        </div>
      )}
    </>
  );
  if (!open) return <GlossCard data-specialty={s.id} data-coming-soon aria-label={`${s.name}: coming soon`} className={cn("w-full", comingSoonCls)}>{body}</GlossCard>;
  return (
    <Link to="/practicelab/$specialtyId" params={{ specialtyId: s.id }} className="flex w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
      <GlossCard color={s.color} data-specialty={s.id} className="w-full transition-shadow hover:shadow-lg">{body}</GlossCard>
    </Link>
  );
}

/** /practicelab/<specialty> — one card per topic. */
export function SpecialtyPage({ s }: { s: Specialty }) {
  const { state } = useApp();
  const ready = useReady();
  return (
    <div>
      <CasesBreadcrumb specialty={s.id} />
      <PageHeader eyebrow="Cases" title={s.name} intro={s.blurb} />
      {!ready ? <p className="py-8 text-muted-foreground">Loading topics…</p> : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label={`${s.name} topics`}>
          {s.topics.map((t) => <li key={t.id} className="flex"><TopicCard t={t} state={state} /></li>)}
        </ul>
      )}
    </div>
  );
}

function TopicCard({ t, state }: { t: SpecialtyTopic; state: ReturnType<typeof useApp>["state"] }) {
  const open = topicOpen(t, state.role);
  const gem = topicGem(t, state.role);
  const head = (
    <div className="flex items-start gap-3">
      <Pictogram icon={t.icon} className={open ? undefined : "bg-muted text-muted-foreground shadow-none"} />
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-extrabold text-navy">{open && t.topic ? <TopicListLink topic={t.topic} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{t.name}</TopicListLink> : t.name}</h2>
        <p className="text-sm text-muted-foreground">{t.focus}</p>
      </div>
    </div>
  );
  if (!open || !t.topic) return (
    <GlossCard data-topic-card={t.id} data-coming-soon aria-label={`${t.name}: coming soon`} className={cn("w-full", comingSoonCls)}>
      {head}
      <p className="mt-3 flex flex-wrap items-center gap-1.5"><Chip><LockKeyhole className="size-3" aria-hidden /> Coming soon</Chip>{gem && <Chip tone="primary">Quick Gem available</Chip>}</p>
      {gem && <div className="mt-2"><GemLink id={gem.id} title={gem.title} /></div>}
    </GlossCard>
  );
  const p = topicProgress(t.topic, state, state.role);
  const nav = topicNavigator(t, state.role);
  return (
    <GlossCard color="blue" data-topic-card={t.id} achieved={p.core > 0 && p.done === p.core} className="flex w-full flex-col">
      {head}
      <div className="mt-2 flex flex-wrap gap-1.5">{topicShowsDraft(t, state.role) && <DraftBadge />}<Chip tone="navy">{caseCountLabel(t.topic)}</Chip></div>
      <div className="mt-3">
        <p className="mb-1 text-xs font-semibold text-muted-foreground">{p.done} of {p.core} completed safely</p>
        <Bar value={p.core ? (p.done / p.core) * 100 : 0} tone={p.done === p.core ? "success" : "primary"} label={`${t.name} progress`} />
      </div>
      {p.upNext && <p className="mt-3 text-sm"><Chip tone="primary">Up next</Chip> <CaseLink topic={t.topic} caseId={p.upNext.case.id} className="font-semibold text-navy hover:underline">Case {p.upNext.number}: {p.upNext.case.title}</CaseLink></p>}
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4">
        <Button asChild className="min-h-11 sm:min-h-9"><TopicListLink topic={t.topic}>Open {t.name} cases<ArrowRight /></TopicListLink></Button>
        {nav && <Button asChild variant="outline" className="min-h-11 sm:min-h-9"><HelpMeDecideLink topic={nav.topic}>Help me decide<Compass /></HelpMeDecideLink></Button>}
        {gem && <GemLink id={gem.id} title={gem.title} />}
      </div>
    </GlossCard>
  );
}
