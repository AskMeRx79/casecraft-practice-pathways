## Project rules
- The app is a fully static TanStack Start SPA (`spa.enabled` in `vite.config.ts`): `bun run build` prerenders one app shell into `dist/client` (plus `404.html` for deep links and the generated `sw.js`); there is no server runtime, so do not add server functions, server routes or SSR-only code.
- `BASE_PATH` (default `/`) sets Vite `base` and the router `basepath`; reference files in `public/` through `withBase()` from `src/lib/base-path.ts`, never as hard-coded `/...` URLs.
- Prototype state lives in one client store (`src/lib/store.tsx`) persisted to IndexedDB, with a local sync-event queue flushed when online; no backend yet, so this is the single place to swap in a real API.
- Seeded content is assembled by `src/lib/data.ts` from focused browser-safe clinical modules; all cases must be fictional and never contain patient-identifiable data.
- tsconfig has `noUncheckedIndexedAccess`/`exactOptionalPropertyTypes` off to keep prototype code concise.
- Pathway consultations share one case runner with per-case progress and immutable decision-time information records in the central store, so cases never overwrite each other.
- Monographs use modular MISTIME records with review metadata and a shared Quick View/Deep Dive renderer, keeping reference entry points consistent.
- Only the guarded offline wrapper registers the generated PWA worker (scoped to the base path) on production, non-framed origins; HTML is network-first with the precached shell as the offline fallback, so stale shells are avoided.

- Academy encounters extend the seeded case bank through a browser-safe content module; pure deterministic prescribing rules gate safe completion, and neither AI text nor educator-preview role toggles can override critical failures.
- Prescription drafts, immutable attempts and journal appraisals persist in the existing central IndexedDB store, preserving device-local prototype boundaries.
- Curated resources retain verification/access metadata, and ICB preferences are configurable demo/unconfigured records; live formulary and supply verification must never be implied.

- A shared browser-safe monograph illustration registry supplies bundled images, accessible mechanism metadata and offline-pack URLs, preventing reference entry points from drifting.
- Shared card surfaces paint the clipped specular layer at z-index 1, direct content at 2 and the edge bevel at 3; never use a negative reflection layer, which can hide behind the background.
- Serve transparent outlined vector logos from public/brand through surface-aware BrandLogo; derive small raster app icons from the simplified vector and use navy only for platform-required opaque icon backing, keeping contrast consistent without font dependencies.
- Committed decision teaching uses browser-safe case-specific records with a generic evidence-based fallback; question retries preserve immutable attempts and findings while clearing only the latest answer/completion, and Rx corrections describe saved submitted fields without changing deterministic safety gates.
- Keep context-contrast encounters independently keyed and append-only after the core pathway; a pure shared treatment-context rule supplies post-commit teaching and conservative Rx validation, so saved facts never mutate when comparing patients.
- A shared clinical-technique registry connects scene photographs (metadata in `src/assets/*.asset.json`, files bundled from `src/assets/clinical-photos/` when present, otherwise the `public/clinical/*.svg` diagram or no image) and optional separately attributed findings photographs, source-linked teaching, case actions, accessible enlargement and offline packs; portrait identity is defined only by fictional history, never inferred from pixels.
- Learn uses accessible shared tabs to separate ordered technique cards from existing learning-goal resources, keeping each scene and its teaching metadata in the registry.

- Persist an independent case-aware drug-choice verdict on each new prescribing attempt; derive legacy display without mutating history, and never allow a correct drug verdict to bypass full prescription safety gates.
- Failed browser module imports recover before app bootstrap and at route boundaries with at most one online document reload per tab session; router-only retries retain rejected imports, and learning data/caches must not be cleared.
- Laboratory-request practice shares a browser-safe state machine and renderer between Learn and eligible case Results panels; save case requests independently by case ID in the central store, keeping accepted, postponed and simulated-sent states distinct and clinical decision gates unchanged so simulated dispatch never implies real dispatch or a safety pass.
- Define the shared React context separately from store/provider exports so refreshing store code cannot split provider and consumer context identity.
- Case presentation separates consultation from committed feedback and deduplicates technique IDs across requested findings; Learn presents one technique at a time to reduce visual repetition without changing clinical gates or saved history.
- Quick Gems (one-page visual crib sheets) live in a browser-safe data module rendered by a single printable route, so new topics are data-only additions.
- Lunchtime practice draws a deterministic daily subset from a curated browser-safe question bank (no AI-generated answers) with independent central-store progress that resets per day, keeping informal retries separate from assessment and prescribing results.
- The menu has five sections defined once in `src/lib/sections.ts` (top nav, phone bottom tab bar and in-page section sub-nav all read it); the first-visit introduction shares one `HowItWorks` content component between Home and the case-page dialog, with dismissal in `settings.introDismissed`.
