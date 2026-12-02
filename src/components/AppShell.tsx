import { Link, useRouterState } from "@tanstack/react-router";
import { UK_GUIDANCE_NOTE } from "./kit";
import { useEffect, useState, type ReactNode } from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { useApp } from "@/lib/store";
import { BrandLogo } from "./BrandLogo";
import { BottomNav, SectionNav, TopNav } from "./SectionNav";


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
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <div id="app-shell-print-hide" className="px-3 pt-3 sm:px-5">
        <header className="navy-band mx-auto max-w-7xl rounded-3xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/" aria-label="Flexylen PracticeLab home" className="flex flex-wrap items-center gap-2">
              <BrandLogo surface="dark" />
              <span className="text-xs font-semibold text-navy-muted">PracticeLab</span>
            </Link>
            <div className="ml-auto flex flex-wrap items-center gap-2 text-xs" aria-live="polite">
              {!online && (
                <button
                  onClick={() => update((s) => ({ ...s, forceOffline: false }))}
                  className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground"
                  title={state.forceOffline ? "Simulated offline – click to go back online" : "You are offline"}
                >
                  <WifiOff className="size-3.5" />
                  Offline{queued ? ` · ${queued} queued` : ""}
                </button>
              )}
              {online && syncing && (
                <span className="flex items-center gap-1.5 rounded-full bg-navy-foreground/10 px-3 py-1.5">
                  <RefreshCw className="size-3.5 animate-spin" /> Syncing…
                </span>
              )}
              {state.role !== "learner" && (
                <Link to="/profile" hash="educator-settings" className="rounded-full bg-navy-foreground/10 px-3 py-1.5 font-semibold">
                  Viewing as {state.role === "advisor" ? "Advisor" : "Supervisor"}
                </Link>
              )}
            </div>
          </div>
          <TopNav key={hydrated ? "client" : "prerender"} path={path} />
        </header>
      </div>
      {!online && (
        <div className="mx-auto mt-3 max-w-7xl px-3 sm:px-5">
          <div className="flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-2.5 text-sm text-navy" role="status"><WifiOff className="mt-0.5 size-4 shrink-0 text-primary" />
            You're offline. Downloaded cases, quick references, quizzes and reflections still work; progress is queued and will sync when you reconnect. Live AI Advisor, current evidence lookup and human advisor messaging are paused.
          </div>
        </div>
      )}
      <main data-section={path === "/learn" || path.startsWith("/library") ? "learning" : ["/cpd","/advisor","/passport"].some(p=>path.startsWith(p)) ? "reflection" : path.startsWith("/practicelab") || path.startsWith("/academy") || path === "/missions" ? "consultation" : "home"} className="mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-5 sm:py-8">{hydrated && <SectionNav path={path} />}{children}</main>
      <footer className="mt-10 bg-navy-deep text-navy-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs">
          <Link to="/" aria-label="Flexylen PracticeLab home" className="flex items-center gap-2"><BrandLogo surface="dark" /><span className="text-xs font-semibold">PracticeLab</span></Link>
          <span className="text-navy-muted">Educational support, not a substitute for clinical judgement · {UK_GUIDANCE_NOTE} · All cases fictional; patient and scene images are AI-generated · Human advisors do not provide emergency clinical support.</span>
        </div>
      </footer>
      <BottomNav key={hydrated ? "client" : "prerender"} path={path} />
    </div>
  );
}
