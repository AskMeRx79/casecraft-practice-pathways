import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Wifi, WifiOff, RefreshCw, FlaskConical, GraduationCap, MessagesSquare, Award, Target, Library, FileCheck2, Settings, Home, Pill } from "lucide-react";
import { useApp } from "@/lib/store";
import { fmtDate } from "./kit";
import { cn } from "@/lib/utils";
import type { RoleId } from "@/lib/data";
import { BrandLogo } from "./BrandLogo";

const nav = [
  { to: "/", label: "Home", icon: Home },
  { to: "/practicelab", label: "PracticeLab", icon: FlaskConical },
  { to: "/learn", label: "Learn", icon: GraduationCap, accent: "gold" },
  { accent: "purple", to: "/advisor", label: "Advisor", icon: MessagesSquare },
  { accent: "purple", to: "/passport", label: "Skills Passport", icon: Award },
  { accent: "emerald", to: "/missions", label: "Missions", icon: Target },
  { accent: "gold", to: "/library", label: "Library", icon: Library },
  { accent: "gold", to: "/monographs", label: "Drug Monographs", icon: Pill },
  { accent: "purple", to: "/cpd", label: "CPD Record", icon: FileCheck2 },
  { to: "/profile", label: "Profile", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { state, online, syncing, update } = useApp();
  const routerPath = useRouterState({ select: (s) => s.location.pathname });
  // The static build prerenders this shell once (at "/"), and React does not patch attribute
  // mismatches on hydration. Compute route-dependent state only after mount so the active
  // nav item and section styling always match the real page.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const path = hydrated ? routerPath : "";
  const queued = state.events.filter((e) => !e.synced).length;

  return (
    <div className="flex min-h-screen flex-col">
      <div id="app-shell-print-hide" className="px-3 pt-3 sm:px-5">
        <header className="navy-band mx-auto max-w-7xl rounded-3xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/" aria-label="Flexylen PracticeLab home" className="flex flex-wrap items-center gap-2">
              <BrandLogo surface="dark" />
              <span className="text-xs font-semibold text-navy-muted">PracticeLab</span>
            </Link>
            <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => update((s) => ({ ...s, forceOffline: !s.forceOffline }))}
                className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold", online ? "bg-navy-foreground/10" : "bg-primary text-primary-foreground")}
                aria-label={online ? "Online – click to simulate offline" : "Offline – click to go back online"}
                title="Toggle simulated offline mode"
              >
                {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
                {online ? "Online" : "Offline mode"}
              </button>
              <span className="hidden items-center gap-1.5 rounded-full bg-navy-foreground/10 px-3 py-1.5 sm:flex" aria-live="polite">
                <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
                {syncing ? "Syncing…" : queued ? `${queued} queued` : `Last synced ${fmtDate(state.lastSynced)}`}
              </span>
              <label className="flex items-center gap-1.5 rounded-full bg-navy-foreground/10 px-2 py-1">
                <span className="sr-only sm:not-sr-only text-navy-muted">View as</span>
                <select
                  value={state.role}
                  onChange={(e) => update((s) => ({ ...s, role: e.target.value as RoleId }))}
                  className="rounded-full bg-transparent px-1 py-0.5 font-semibold text-navy-foreground outline-none [&>option]:text-foreground"
                >
                  <option value="learner">Learner</option>
                  <option value="advisor">Advisor</option>
                  <option value="supervisor">Supervisor</option>
                </select>
              </label>
            </div>
          </div>
          <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto pb-1" aria-label="Primary">
            {nav.map((n) => {
              const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
              return (
                <Link key={n.to} to={n.to} data-active={active} className={cn("brand-nav", "accent" in n && `nav-${n.accent}`,"flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors", active ? "shadow" : "text-navy-muted hover:bg-navy-foreground/10 hover:text-navy-foreground")}>
                  <n.icon className="size-4" /> {n.label}
                </Link>
              );
            })}
          </nav>
        </header>
      </div>
      {!online && (
        <div className="mx-auto mt-3 max-w-7xl px-3 sm:px-5">
          <div className="flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-2.5 text-sm text-navy" role="status"><WifiOff className="mt-0.5 size-4 shrink-0 text-primary" />
            You're offline. Downloaded cases, quick references, quizzes and reflections still work; progress is queued and will sync when you reconnect. Live AI Advisor, current evidence lookup and human advisor messaging are paused.
          </div>
        </div>
      )}
      <main data-section={path === "/learn" || path.startsWith("/library") ? "learning" : ["/cpd","/advisor","/passport"].some(p=>path.startsWith(p)) ? "reflection" : path.startsWith("/practicelab") || path.startsWith("/academy") || path === "/missions" ? "consultation" : "home"} className="mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-5 sm:py-8">{children}</main>
      <footer className="mt-10 bg-navy-deep text-navy-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs">
          <Link to="/" aria-label="Flexylen PracticeLab home" className="flex items-center gap-2"><BrandLogo surface="dark" /><span className="text-xs font-semibold">PracticeLab</span></Link>
          <span className="text-navy-muted">Educational support, not a substitute for clinical judgement · All cases fictional · Human advisors do not provide emergency clinical support.</span>
        </div>
      </footer>
    </div>
  );
}
