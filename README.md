# Casecraft Practice Pathways

Build a polished full-stack prototype called "Flexylen PracticeLab" for practical professional learning, starting with pharmacists in UK primary care.

Core product idea:
Flexylen is a digital apprenticeship platform, not a passive LMS. Learners should learn by doing realistic cases, making decisions, seeing consequences, asking for help, reviewing evidence, reflecting, and applying learning in practice. The first complete pathway should be a Hypertension Medication Review.

Design system:
Use the established Flexylen visual identity:
- dark navy rounded header band
- white/light clinical canvas
- royal/cobalt blue as primary teaching accent
- selective red for alerts, safety and critical decisions
- blue circular pictogram icons
- rounded white/light-grey cards with subtle borders
- realistic clinical imagery placeholders and clean medical diagrams
- strong dark-navy headings
- compact references panels
- generous whitespace
- premium healthcare e-learning aesthetic
Avoid generic green/gold/purple styling.

Information architecture:
Primary navigation:
1. PracticeLab
2. Learn
3. Advisor
4. Skills Passport
5. Missions
6. Library
7. CPD Record
8. Profile / Settings

Home dashboard:
- Greeting and current learning streak
- Continue current case
- Recommended PracticeLab case
- Skills Passport snapshot
- Pending workplace mission
- Recently downloaded offline modules
- Advisor availability
- CPD activity summary

PracticeLab:
Create a full interactive Hypertension Medication Review case.
Scenario:
- Fictional patient "David", age 62
- Hypertension review
- initially present clinic BP and medicines
- learner must actively request/ask for additional information rather than seeing everything at once
- possible findings include home BP values, adherence information, postural symptoms, blood results, medicine history and cardiovascular risk
- include branching choices and consequences
- each decision should reveal feedback only after the learner commits
- include "What would you do next?" moments
- include a structured debrief at end

Case interface:
- patient panel
- conversation/transcript area
- available actions: Ask, Examine, Check Medicines, Check Observations, Check Results, Review History
- decision cards
- progress indicator
- evidence drawer
- advisor button
- save offline status
- notes panel
- "commit decision" button
- clear distinction between known facts and information not yet requested

Advisor:
Create an "Advisor Ladder":
Level 1 AI Coach:
- Socratic style
- asks guiding questions instead of immediately giving answers
- gives hints in escalating levels
Level 2 AI Consultant:
- more direct clinical explanation
- shows source cards / citations placeholders for NICE, BNF, SPS, MHRA, emc
- visually label "Evidence-grounded explanation"
Level 3 Human Advisor:
- learner submits "What I think is happening", "What I would do", "What I am unsure about"
- advisor dashboard view shows concise case context plus learner reasoning
- provide prototype states for pending, answered and escalated queries
- support profession-neutral naming later (Clinical Pharmacist, Nurse Consultant, Physiotherapist etc.)

Evidence Drawer:
- NICE
- BNF
- SPS
- MHRA
- emc
- relevant journal update
- Flexylen quick reference
- show downloaded/offline availability
- record when a learner opens a source during a case
- visually distinguish "current source", "local quick reference" and "journal evidence"

Learn:
Short supporting knowledge resources linked to case needs:
- 5–8 min Clinical Pearl
- 12–15 min Clinical Refresher
- 25–30 min Applied CPD
Do not present a wall of courses.
Use "What do you want to get better at doing?" as the main framing.

Skills Passport:
For Hypertension Medication Review show competencies:
- Assessment
- Clinical reasoning
- Pharmacology
- Monitoring
- Safety-netting
- Documentation
Use progress bars and evidence counts.
Show:
- cases completed
- workplace missions evidenced
- clinician reviews
- last assessed date
- confidence vs assessed competence (keep distinct)

Missions:
After a case, give a real-world application task such as:
"During your next suitable hypertension review, ask specifically about postural symptoms and document standing BP where clinically appropriate."
Allow:
- Yes, applied
- Not yet
- Not applicable
If applied, capture a short reflection and impact statement.
Never request patient-identifiable information.

CPD Record:
Generate a structured reflection from learning:
- What did I learn?
- What knowledge did I update?
- What will I do differently?
- How will I evidence impact?
- completion date
- learning time
- assessment score
- linked case
- linked workplace mission
Include a printable/exportable visual certificate placeholder but clearly label "Completion record – not formal accreditation" unless accredited status is configured.

Offline-first behaviour:
Implement as an installable PWA.
- service worker/app shell caching
- downloadable module packs
- IndexedDB/local persistence for downloaded case data, images, decisions, notes, quiz responses and completion state
- clear offline indicator in header
- allow PracticeLab case, evidence quick references, quizzes and reflection to work offline
- queue progress events locally
- sync when connection returns
- show "Last synced" state
- online-only features should be clearly labelled: live AI Advisor, current evidence lookup, human advisor messaging
- when offline, AI Advisor should degrade gracefully to pre-authored tiered hints and expert explanations rather than failing
- no fake claim of full offline LLM

Assessment:
At end of Hypertension case:
- 5-question assessment
- include pharmacology, monitoring, safety and applied decision-making
- 80% pass threshold
- immediate explanation after each submitted answer
- one new transfer scenario, not just recall
- allow retry with feedback
- store score in Skills Passport

Spaced learning:
Create a "Recall" card:
- schedule-like UI for 7–14 day follow-up retrieval prompt
- prototype one follow-up question linked to hypertension case
- show status: due / completed
No need for actual notification infrastructure yet, but data model should support it.

Supervisor / Advisor dashboard:
Add a role switcher in prototype so we can view:
Learner
Advisor
Supervisor
Supervisor sees:
- cohort competency heatmap
- cases completed
- assessment performance
- workplace mission evidence
- learners needing support
- advisor interventions
- no patient-identifiable information

Profile / Settings:
- profession
- role
- region
- ICB/organisation field for future local formulary integration
- preferred advisor type
- offline downloads
- accessibility options
- data/privacy controls

Data model:
Use realistic mock data and create clean reusable entities for:
users, roles, professions, cases, case_steps, actions, decisions, evidence_sources, advisor_threads, advisor_messages, competencies, assessments, assessment_attempts, missions, reflections, offline_downloads, sync_events.

Safety / governance:
- Never include real patient-identifiable data in seeded content
- clearly label fictional cases
- no autonomous prescribing
- show "educational support, not a substitute for clinical judgement"
- evidence cards include source, version/date, last reviewed
- create content review status: current / review due / archived
- include audit trail concept
- human advisor escalation should never be presented as emergency clinical support

Prototype quality:
Make this feel like a real product demo, not wireframes.
Use responsive desktop/tablet/mobile layouts.
Seed enough data to click through the entire learner journey:
Dashboard → Hypertension case → Advisor → Evidence Drawer → decision → debrief → assessment → mission → skills passport → CPD reflection.
Add tasteful animations and loading states.
Use accessible contrast and keyboard-friendly controls.

Deliver a working interactive prototype with all core screens connected.

## Development

Requirements: [Bun](https://bun.sh) 1.4 (Node.js 22 also works for running the scripts).

```sh
bun install          # install dependencies (CI uses --frozen-lockfile)
bun run dev          # dev server on http://localhost:8080
bun run test         # Vitest suite
bun run lint         # ESLint + Prettier
bunx tsc --noEmit    # type-check
```

The app is a client-only TanStack Start SPA: all state lives in the browser
(IndexedDB), and there is no server runtime.

## Build

```sh
bun run build                                         # served from the domain root "/"
BASE_PATH=/casecraft-practice-pathways/ bun run build # served from a sub-path (GitHub Pages)
BASE_PATH=/casecraft-practice-pathways/ bun run preview # GitHub Pages-like static server on :4173
```

The build writes a fully static site to `dist/client`:

- `index.html` – the prerendered app shell; `404.html` – a copy of it, so static
  hosts that serve `404.html` for unknown paths (GitHub Pages) boot the router on
  deep links such as `/practicelab/hypertension/foundation`.
- `assets/`, `brand/`, `clinical/`, `manifest.webmanifest`, favicons.
- `sw.js` + `workbox-*.js` – the offline service worker (vite-plugin-pwa).

`BASE_PATH` (default `/`) is used for Vite `base` and the router `basepath`, so
asset URLs, links, the web manifest, icons and the service worker scope all follow
it. Any static host works; upload the contents of `dist/client`.

## Deploy to GitHub Pages

`.github/workflows/deploy.yml` runs on every push to `main` (and manually via
*Run workflow*): it installs with Bun, runs the tests, builds with
`BASE_PATH=/casecraft-practice-pathways/` and publishes `dist/client` with
GitHub Pages actions.

One-time setup: in the GitHub repository go to **Settings → Pages** and set
**Source** to **GitHub Actions**. The site is then published at
<https://askmerx79.github.io/casecraft-practice-pathways/>.

If the repository is renamed, or the site moves to a custom domain served from
the root, change `BASE_PATH` in the workflow (use `/` for a root domain).

## Clinical scene photographs (to add)

Eight photographs used by the examination-technique cards were stored on
Lovable's asset host and are not in this repository. Their metadata is kept in
`src/assets/*.asset.json` (the `url` there points at Lovable and is no longer
used). Until the files are added, the cards fall back to the bundled
`public/clinical/*.svg` instructional diagrams, or show no image where there is
no diagram (the seated BP scene and the CDC fundus photograph).

Download each image from the Lovable project and save it with exactly this path
and file name; it is bundled and used automatically on the next build (no code
change needed):

| Metadata file | Save the image as | Used by |
| --- | --- | --- |
| `src/assets/seated-bp-consultation.jpg.asset.json` | `src/assets/clinical-photos/seated-bp-consultation.jpg` | Seated BP technique |
| `src/assets/flexylen-pulse-palpation.png.asset.json` | `src/assets/clinical-photos/flexylen-pulse-palpation.png` | Pulse technique |
| `src/assets/flexylen-cuff-sizing-both-arms.png.asset.json` | `src/assets/clinical-photos/flexylen-cuff-sizing-both-arms.png` | Both arms / cuff size |
| `src/assets/flexylen-abpm-hbpm-diary.png.asset.json` | `src/assets/clinical-photos/flexylen-abpm-hbpm-diary.png` | ABPM / HBPM |
| `src/assets/flexylen-postural-bp-standing.png.asset.json` | `src/assets/clinical-photos/flexylen-postural-bp-standing.png` | Lying-to-standing BP |
| `src/assets/flexylen-ankle-oedema-examination.png.asset.json` | `src/assets/clinical-photos/flexylen-ankle-oedema-examination.png` | Ankle oedema |
| `src/assets/flexylen-fundoscopy-examination.png.asset.json` | `src/assets/clinical-photos/flexylen-fundoscopy-examination.png` | Retina examination scene |
| `src/assets/cdc-20475-hypertensive-retinopathy.jpg.asset.json` | `src/assets/clinical-photos/cdc-20475-hypertensive-retinopathy.jpg` | Retinal findings (CDC PHIL 20475) |

The lookup is by the `original_filename` in each `.asset.json`
(see `src/lib/clinical-techniques.ts`). Several PNGs are over 2 MB; files larger
than 5 MB are not precached for offline use.
