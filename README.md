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

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/60c75fcf-4139-4f45-90fe-b9c35edf7a4b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
