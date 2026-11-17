<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Prototype state lives in one client store (`src/lib/store.tsx`) persisted to IndexedDB, with a local sync-event queue flushed when online; no backend yet, so this is the single place to swap in a real API.
- Seeded content is assembled by `src/lib/data.ts` from focused browser-safe clinical modules; all cases must be fictional and never contain patient-identifiable data.
- tsconfig has `noUncheckedIndexedAccess`/`exactOptionalPropertyTypes` off to keep prototype code concise.
- Pathway consultations share one case runner with per-case progress and immutable decision-time information records in the central store, so cases never overwrite each other.
- Monographs use modular MISTIME records with review metadata and a shared Quick View/Deep Dive renderer, keeping reference entry points consistent.
- Only the guarded offline wrapper registers the generated PWA worker on published, non-preview origins; HTML is network-first to avoid stale previews.

- Academy encounters extend the seeded case bank through a browser-safe content module; pure deterministic prescribing rules gate safe completion, and neither AI text nor educator-preview role toggles can override critical failures.
- Prescription drafts, immutable attempts and journal appraisals persist in the existing central IndexedDB store, preserving device-local prototype boundaries.
- Curated resources retain verification/access metadata, and ICB preferences are configurable demo/unconfigured records; live formulary and supply verification must never be implied.

- A shared browser-safe monograph illustration registry supplies bundled images, accessible mechanism metadata and offline-pack URLs, preventing reference entry points from drifting.
- Shared card surfaces paint the clipped specular layer at z-index 1, direct content at 2 and the edge bevel at 3; never use a negative reflection layer, which can hide behind the background.
- Serve transparent outlined vector logos from public/brand through surface-aware BrandLogo; derive small raster app icons from the simplified vector and use navy only for platform-required opaque icon backing, keeping contrast consistent without font dependencies.
- Committed decision teaching uses browser-safe case-specific records with a generic evidence-based fallback; question retries preserve immutable attempts and findings while clearing only the latest answer/completion, and Rx corrections describe saved submitted fields without changing deterministic safety gates.
- Keep context-contrast encounters independently keyed and append-only after the core pathway; a pure shared treatment-context rule supplies post-commit teaching and conservative Rx validation, so saved facts never mutate when comparing patients.
- A shared clinical-technique registry connects CDN scene pointers and optional separately attributed findings photographs, source-linked teaching, case actions, accessible enlargement and offline packs; portrait identity is defined only by fictional history, never inferred from pixels.
- Learn uses accessible shared tabs to separate ordered technique cards from existing learning-goal resources, keeping each scene and its teaching metadata in the registry.

- Persist an independent case-aware drug-choice verdict on each new prescribing attempt; derive legacy display without mutating history, and never allow a correct drug verdict to bypass full prescription safety gates.
- Failed browser module imports recover before app bootstrap and at route boundaries with at most one online document reload per tab session; router-only retries retain rejected imports, and learning data/caches must not be cleared.
- Laboratory-request practice shares a browser-safe state machine and renderer between Learn and eligible case Results panels; save case requests independently by case ID in the central store, keeping accepted, postponed and simulated-sent states distinct and clinical decision gates unchanged so simulated dispatch never implies real dispatch or a safety pass.
- Define the shared React context separately from store/provider exports so refreshing store code cannot split provider and consumer context identity.
- Case presentation separates consultation from committed feedback and deduplicates technique IDs across requested findings; Learn presents one technique at a time to reduce visual repetition without changing clinical gates or saved history.
- Quick Gems (one-page visual crib sheets) live in a browser-safe data module rendered by a single printable route, so new topics are data-only additions.
- Lunchtime practice draws a deterministic daily subset from a curated browser-safe question bank (no AI-generated answers) with independent central-store progress that resets per day, keeping informal retries separate from assessment and prescribing results.
