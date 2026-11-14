import { createFileRoute } from "@tanstack/react-router";
import { UserRound, Accessibility, HardDriveDownload, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { professions, modulePacks } from "@/lib/data";
import { useApp, type AppState } from "@/lib/store";
import { PageHeader, Panel, Chip } from "@/components/kit";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { formularies, getFormulary } from "@/lib/formulary";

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
      <PageHeader eyebrow="Profile / Settings" title="Amara Okafor" intro="Your profession shapes case language and advisor titles." />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Professional details" icon={UserRound}>
          <div className="space-y-3 text-sm font-semibold text-navy">
            <label className="block">Profession<select className={sel} value={state.settings.profession} onChange={(e) => set("profession", e.target.value)}>{professions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="block">Role<Input className="mt-1 font-normal" value={state.settings.role} onChange={(e) => set("role", e.target.value)} /></label>
            <label className="block">Region<select className={sel} value={state.settings.region} onChange={(e) => set("region", e.target.value)}>{["North West", "North East and Yorkshire", "Midlands", "East of England", "London", "South East", "South West"].map((r) => <option key={r}>{r}</option>)}</select></label>
            <label className="block">ICB / organisation<Input className="mt-1 font-normal" value={state.settings.organisation} onChange={(e) => set("organisation", e.target.value)} /><span className="text-xs font-normal text-muted-foreground">Confirm your ICB; no real local formulary integration is connected.</span></label>
            <label className="block">Formulary configuration<select aria-label="Formulary configuration" className={sel} value={state.formularyId} onChange={e=>update(s=>({...s,formularyId:e.target.value}))}>{formularies.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label><p className="text-xs font-normal text-muted-foreground">{getFormulary(state.formularyId).version} · Date checked {getFormulary(state.formularyId).checked} · Direct source {getFormulary(state.formularyId).url??'not configured'}. Demo choices are illustrative, not ICB recommendations.</p>
            <label className="block">Preferred advisor<select className={sel} value={state.settings.advisor} onChange={(e) => set("advisor", e.target.value)}><option value="coach">Start with AI Coach</option><option value="consultant">Start with AI Consultant</option><option value="human">Human advisor ({professions.find((p) => p.id === state.settings.profession)?.advisorTitle})</option></select></label>
          </div>
        </Panel>
        <div className="space-y-5">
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
