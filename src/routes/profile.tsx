import { createFileRoute, Link } from "@tanstack/react-router";
import { DRAFT_BADGE, isEducatorView, topics } from "@/lib/topics";
import { pilots } from "@/lib/pilots";
import { UserRound, Accessibility, CircleHelp, HardDriveDownload, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { professions, modulePacks, type RoleId } from "@/lib/data";
import { useApp, type AppState } from "@/lib/store";
import { PageHeader, Panel, Chip, fmtDate } from "@/components/kit";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { formularies, getFormulary } from "@/lib/formulary";

const draftNames = topics.filter((t) => t.status === "draft").map((t) => t.name).join(", ") || "none";
export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { title: "Profile & Settings – Flexylen PracticeLab" },
    { name: "description", content: "Profession, organisation, advisor preference, offline downloads, accessibility and privacy." },
    { property: "og:title", content: "Profile & Settings – Flexylen PracticeLab" },
    { property: "og:description", content: "Manage your PracticeLab profile and preferences." },
  ] }),
  component: Profile,
});

type S = AppState["settings"];

function Profile() {
  const { state, update, reset } = useApp();
  const set = <K extends keyof S>(k: K, v: S[K]) => update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));
  const sel = "mt-1 block w-full rounded-lg border bg-card p-2 text-sm font-normal";
  return (
    <div>
      <PageHeader eyebrow="Profile / Settings" title={state.settings.learnerName.trim() || "Your profile"} intro="Your profession shapes case language and advisor titles." />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Professional details" icon={UserRound}>
          <div className="space-y-3 text-sm font-semibold text-navy">
            <label className="block">Your name<Input className="mt-1 font-normal" value={state.settings.learnerName} placeholder="What should we call you?" maxLength={40} autoComplete="given-name" onChange={(e) => set("learnerName", e.target.value)} /><span className="text-xs font-normal text-muted-foreground">Used for your greeting and completion record. Stored only on this device.</span></label>
            <label className="block">Profession<select className={sel} value={state.settings.profession} onChange={(e) => set("profession", e.target.value)}><option value="">Choose your profession</option>{professions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="block">Role<Input className="mt-1 font-normal" value={state.settings.role} placeholder="e.g. PCN clinical pharmacist" onChange={(e) => set("role", e.target.value)} /></label>
            <label className="block">Region<select className={sel} value={state.settings.region} onChange={(e) => set("region", e.target.value)}><option value="">Choose your region</option>{["North West", "North East and Yorkshire", "Midlands", "East of England", "London", "South East", "South West"].map((r) => <option key={r}>{r}</option>)}</select></label>
            <label className="block">ICB / organisation<Input className="mt-1 font-normal" value={state.settings.organisation} placeholder="e.g. your ICB or practice" onChange={(e) => set("organisation", e.target.value)} /><span className="text-xs font-normal text-muted-foreground">For your own record only. Formulary examples in cases are illustrative — not your ICB's formulary.</span></label>
            <label className="block">Preferred advisor<select className={sel} value={state.settings.advisor} onChange={(e) => set("advisor", e.target.value)}><option value="coach">Start with AI Coach</option><option value="consultant">Start with AI Consultant</option><option value="human">Human advisor ({professions.find((p) => p.id === state.settings.profession)?.advisorTitle})</option></select></label>
          </div>
        </Panel>
        <div className="space-y-5">
          <EducatorSettings />
          <Panel title="Getting started" icon={CircleHelp}>
            <p className="text-sm text-muted-foreground">The short "How PracticeLab works" introduction on Home.</p>
            <Button variant="outline" size="sm" className="mt-3" disabled={!state.settings.introDismissed} onClick={() => { set("introDismissed", false); toast.success("The introduction is back on Home"); }}>{state.settings.introDismissed ? "Show the introduction again" : "Introduction is showing on Home"}</Button>
          </Panel>
          <Panel title="Accessibility" icon={Accessibility}>
            <Toggle label="Larger text" checked={state.settings.largeText} onChange={(v) => set("largeText", v)} />
            <Toggle label="Reduce motion" checked={state.settings.reduceMotion} onChange={(v) => set("reduceMotion", v)} />
          </Panel>
          <Panel title="Offline downloads" icon={HardDriveDownload}>
            <ul className="space-y-1.5 text-sm">{modulePacks.map((p) => <li key={p.id} className="flex justify-between"><span>{p.title}</span>{state.downloads[p.id] ? <Chip tone="ok">{p.sizeMb} MB</Chip> : <Chip>Not downloaded</Chip>}</li>)}</ul>
            <p className="mt-2 text-xs text-muted-foreground">Stored on this device. Install the app from your browser menu (“Add to Home Screen”).</p>
          </Panel>
          <Panel title="Data & privacy" icon={ShieldCheck}>
            <Toggle label="Share anonymised learning analytics with my supervisor" checked={state.settings.analytics} onChange={(v) => set("analytics", v)} />
            <p className="mt-2 text-xs text-muted-foreground">We never store patient-identifiable information. Your reflections stay private unless you share them.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => { const b = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "flexylen-my-data.json"; a.click(); }}>Export my data</Button>
              <Button variant="alert" size="sm" onClick={() => { if (confirm("Reset all prototype progress on this device?")) { reset(); toast.success("Progress reset"); } }}>Reset prototype data</Button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center justify-between gap-3 py-1.5 text-sm text-navy">{label}<Switch checked={checked} onCheckedChange={onChange} /></label>;
}

/** Behind-the-scenes prototype controls, kept off learner pages. */
function EducatorSettings() {
  const { state, update } = useApp();
  const sel = "mt-1 block w-full rounded-lg border bg-card p-2 text-sm font-normal";
  const f = getFormulary(state.formularyId);
  return (
    <section id="educator-settings" className="scroll-mt-6">
      <Panel title="Educator & demo settings" icon={SlidersHorizontal}>
        <p className="mb-3 text-xs text-muted-foreground">For educators and demonstrations. These are prototype views, not verified permissions or real sign-off.</p>
        <div className="space-y-3 text-sm font-semibold text-navy">
          <label className="block">View as<select aria-label="View as" className={sel} value={state.role} onChange={(e) => update((s) => ({ ...s, role: e.target.value as RoleId }))}><option value="learner">Learner</option><option value="advisor">Advisor</option><option value="supervisor">Supervisor</option></select></label>
          <Toggle label="Educator preview — open all cases" checked={state.role !== "learner"} onChange={(v) => update((s) => ({ ...s, role: v ? (s.role === "learner" ? "supervisor" : s.role) : "learner" }))} />
          <p className="text-xs font-normal text-muted-foreground">The educator view also shows draft topics ({draftNames}), each marked “{DRAFT_BADGE}”. Learners do not see them.</p>
          {isEducatorView(state.role) && (
            <div data-design-pilots className="rounded-xl border border-dashed p-3">
              <p className="font-extrabold"><Link to="/pilots" className="text-primary hover:underline">Design pilots</Link></p>
              <p className="text-xs font-normal text-muted-foreground">Educator-only lipid UX pilots for clinical comparison ({DRAFT_BADGE}).</p>
              <ul className="mt-1 space-y-0.5 font-normal">{pilots.map((p) => <li key={p.id}><Link to={p.path} className="inline-flex min-h-11 items-center text-primary hover:underline">{p.title}</Link></li>)}</ul>
            </div>
          )}
          <Toggle label="Simulate offline mode" checked={state.forceOffline} onChange={(v) => update((s) => ({ ...s, forceOffline: v }))} />
          <p className="text-xs font-normal text-muted-foreground">{state.lastSynced ? `Last synced ${fmtDate(state.lastSynced)}` : "Not synced yet"} · {state.events.filter((e) => !e.synced).length} events queued on this device.</p>
          <label className="block">Formulary configuration<select aria-label="Formulary configuration" className={sel} value={state.formularyId} onChange={(e) => update((s) => ({ ...s, formularyId: e.target.value }))}>{formularies.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <p className="text-xs font-normal text-muted-foreground">{f.status === "demo" ? "DEMO — illustrative" : f.status.replaceAll("_", " ")} · {f.version} · Date checked {f.checked} · Direct source {f.url ?? "not configured"}. Demo choices are illustrative, not ICB recommendations; no live formulary or supply verification is connected.</p>
        </div>
      </Panel>
    </section>
  );
}
