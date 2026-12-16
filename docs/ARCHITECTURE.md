# Technical Architecture

## 1. Overview

AI Engineer Academy is a local, two-process application:

1. **Node HTTP server** (`server/server.mjs`) — static files, local lab execution, optional DeepSeek proxy, and mode availability.
2. **Browser ES Modules** (`public/js/*.js`) — all UI, game logic, progress, SVG art, and local portfolio generation.

No bundler, framework, database, Docker, or cloud service is required. The browser has no direct model API access and never receives key values.

```text
Browser (127.0.0.1:4320)
  ├─ GET /, /styles.css, /js/*.js, /curriculum/*.json   (static)
  ├─ GET /api/status                                   (booleans only)
  ├─ POST /api/lab/run  {labId, mode:"simulation", params}
  │     └─ server spawns python3 labs/chXX/simulate.py with stdin JSON, no network/key
  └─ POST /api/tutor {mode:"deepseek", intent:"tutor", message, context}
        └─ only if key configured; explicit user consent; server calls DeepSeek
```

## 2. Project layout and ownership

| Area | Files | Owner / rule |
|---|---|---|
| Server | `server/server.mjs` | Routes, static safety, CSP, lab process, tutor proxy |
| Curriculum | `curriculum/chapters/*.json`, `curriculum/*.json` | Single source of learning content; generated docs derive from it |
| Progress rules | `public/js/progress.js` | Pure functions; no DOM or storage; unit-tested |
| App orchestration | `public/js/app.js` | Routing, localStorage, modals, tutor, mode/profile |
| Onboarding | `public/js/onboarding.js` | Welcome/Profile/Skill Check/Tutorial |
| Mission shell | `public/js/mission.js` | Chapter rail, stage tabs, stage dispatch, completion summaries |
| Stage views | `mission-meta.js`, `mission-rail.js`, `mission-labs.js`, `mission-review.js` | Metadata, hints/Tutor rail, lab form, review check |
| Activities | `public/js/activities.js`, `activities-core.js`, `activities-eval.js`, `activities-capstone.js` | 14 data-driven task renderers |
| Learn interactions | `public/js/learn.js` | 10 data-driven interactive teaching demonstrations |
| Library pages | `public/js/library.js` | Home, cards, glossary, sources, portfolio, settings |
| Portfolio | `public/js/portfolio.js` | Generates Markdown/JSON/CSV/Python references from progress |
| SVG art | `public/js/art.js` | All original characters, icons, logo |
| Labs | `labs/chXX/simulate.py`, `labs/manifest.json` | Deterministic local Python simulations |

## 3. Stage view model

`progress.js` defines a strict order:

```js
const STAGE_ORDER = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];
```

`stageUnlocked` checks:

- chapter is unlocked (previous chapter Review completed; `ch00` is always open);
- previous stage in this chapter is complete;
- the first stage, Story, is always open.

The app reads route `#/chapter/<id>/<stage>`. The chapter shell:

- renders a `chapter rail` from the chapter map;
- renders the stage tabs with done/open/locked state;
- builds stage metadata with `buildStageMeta`;
- renders a `shift brief` rail containing objective, why, steps, criteria, skill chips, hints, solution gate, and Tutor button;
- renders the current stage in `#stage-content`;
- renders Back/Next with a completion gate.

If a chapter or stage is locked, the view shows an explicit gate and a route to the previous required work instead of a blank screen or silent redirect.

## 4. Activity renderer registry

`public/js/activities.js` dispatches by `task.type`. Supported types:

- `requestComposer`
- `codePuzzle`
- `cardBuilder`
- `resourceSelect`
- `nodeBuilder`
- `triage`
- `simulator`
- `datasetAudit`
- `evalWorkbench`
- `archCompare`
- `securityInvestigation`
- `interview`
- `projectStudio`
- `capstone`

Every renderer receives a context with `onSuccess({score, attempts, summary, artifact})`. The app's `completeTaskStage` records evidence via `applyOutcome`, stores the artifact keyed by `${chapterId}-${stage}`, clears the replay flag, saves, and re-renders as a completion summary.

Renderers own only transient widget state. They are intentionally not persisted mid-stage; completed evidence is durable. This is listed in [LIMITATIONS.md](./LIMITATIONS.md).

## 5. Learn interactions

`public/js/learn.js` dispatches by `interactive.type`:

- `requestXray`
- `loopStepper`
- `tradeoffDials`
- `schemaXray`
- `contextBar`
- `miniChoice`
- `archMini`
- `permissionLadder`
- `projectTimeline`
- `moduleMap`

The Learn stage requires all concept tabs to be opened and the interactive to be completed before `Finish Learn` enables. Completion introduces the chapter's skills and unlocks Practice.

## 6. Progress and adaptive evidence

`progress.js` contains:

- `createProgress()` / `normalizeProgress()`: version 1 state shape and defensive normalization.
- `applyDiagnostic()`: initial placement; only answered skills are placed; “unsure” remains unplaced.
- `introduceSkills()`: first learning contact sets Level 1.
- `recordSkillCheck()`: pure evidence reduction. Tracks stage, score, hint level, attempts, independent flag.
- `markStageComplete()`: updates stage state, chapter complete time, onboarding progression.
- `scheduleReviews()`: records `nextReviewAt`, `lastReviewedAt`, `lastReviewScore`.
- `getDueReviews()`, `nextAction()`, `overallCompletion()`: derived views.
- `chapterUnlocked()`, `stageUnlocked()`, `firstIncompleteStage()`: navigation gates.

Skill level rules:

- practice ≥70 → at least Level 2;
- strong practice (≥80, ≤1 hint) + challenge ≥70 → at least Level 3;
- two independent checks (≥80, zero hints) in distinct stages including challenge/lab → at least Level 4;
- three independent checks (≥90, zero hints) in distinct stages including review and challenge/lab → Level 5;
- a review check below 60 drops one level and schedules a one-day review.

The independent flag is `hintLevel === 0 && score >= 80`. A high score obtained with hints is still recorded but does not count toward independent evidence.

### Hints and solution gate

The rail stores `hintsUsed` in `chapters[id].stages[stage]` before completion. A `Show full solution` button only appears after all four hints and sets `solutionShown`. Hint usage is passed into the assessment outcome as `hintLevel`. Story/Learn hints do not affect skill evidence; assessment/lab/review hints do.

### Review

`completeReviewStage` in `app.js`:

1. reads current hint count;
2. records a review check for each `chapter.skills` entry;
3. schedules spaced reviews based on the review score;
4. stores the answers and score in `progress.artifacts[chapterId-review]`;
5. marks Review complete (even when the check score is low);
6. re-renders.

Because review completion is explicit, the next chapter unlocks after a failed review, but the skill level and scheduled review reflect the weak evidence. This matches the learning design: progress is not blocked by one bad check; mastery is still earned.

## 7. Onboarding flow

```
welcome → profile → assessment → tutorial → firstMission
        → guidedPractice → firstChallenge → firstLab → review → done
```

The `assessmentDraft` and `tutorialDraft` are stored under onboarding so refresh can resume a partially completed step. The final tutorial “Begin Mission 00” sets `tutorialDone`, introduces initial skills, sets onboarding to `firstMission`, and navigates to `#/chapter/ch00/story`.

The tutorial itself has three interactions:

1. click the System Prompt in a request bench;
2. click the User Message;
3. choose the server-side API key location.

## 8. Local persistence

- Key: `aie-academy-progress-v1` in browser `localStorage`.
- Saves on every meaningful change (onboarding, stage completion, hint use, mode, reset).
- On boot, `normalizeProgress(JSON.parse(raw))` repairs missing fields and clamps levels to 0–5.
- If storage is corrupt or unavailable, the app starts a fresh progress object and shows a toast; no silent failure.
- No learning data is sent to a server. The downloadable progress JSON is a local copy.

## 9. Local server API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness/version |
| GET | `/api/status` | Availability of simulation/DeepSeek/native modes; key presence only as boolean |
| POST | `/api/lab/run` | Run a whitelisted local simulation |
| POST | `/api/tutor` | Optional DeepSeek Socratic tutor (requires mode, key, origin check) |

### Static file mapping

- `/` and all other non-API paths → `public/`.
- `/curriculum/*` → `curriculum/*`.
- `/labs/*` → `labs/*` (for downloading the Python prototype).
- `sources/` is **not** served over HTTP.
- Paths are normalized and checked to remain inside their allowed root.

### Security measures

- Binds `127.0.0.1` only.
- CSP (self scripts/styles plus inline styles used by data attributes), no external resources.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, permissions policy.
- API POSTs require a same-origin Origin header when present.
- Lab allowlist pattern `^ch\d\d$` plus manifest existence; no shell; stdin JSON only; 10s timeout; API-key environment variables are not forwarded to Python.
- DeepSeek request body limit, message length limit, 1.5s minimum interval, 30s timeout, no key logs; errors are redacted.
- No key ever appears in the status response, HTML, JS, progress JSON, or portfolio exports.

## 10. Lab simulation architecture

Each `labs/chXX/simulate.py`:

- reads `{labId, params}` from stdin;
- uses only Python standard library;
- prints deterministic JSON with `"simulated": true`;
- never fetches the network;
- returns an explicit `ok` and a teaching reason on failure.

The server passes `PATH`, `PYTHONIOENCODING`, and `PYTHONDONTWRITEBYTECODE` only. The UI never marks a local output as an Anthropic API result.

## 11. DeepSeek and Native Claude boundaries

### DeepSeek

- Enabled only if `DEEPSEEK_API_KEY` is present in the server environment.
- Browser gets only `modes.deepseek: boolean`.
- Tutor call requires an explicit checkbox in the modal.
- The server's system prompt instructs the model to teach Socratically, ask one main question, avoid invented Anthropic facts, and label its DeepSeek context.
- DeepSeek is not called by the local lab runner or by page load.
- Live reply testing was not performed in this delivery (no paid call permission/key). No fake DeepSeek result was generated.

### Native Claude

- Native Claude labs are described in chapter lab metadata and UI; the app never proxies Anthropic.
- Agent SDK and Managed Agents features cannot be replaced by DeepSeek; this is stated in the content and boundary notes.
- The local simulation is a separate teaching tool, not a claim to replicate those APIs.

## 12. Portfolio generation

`buildPortfolio(progress, chapters, sources)` derives documents from real state:

- `README.md` (index, completion, evidence, skill map)
- `architecture.md` (architecture artifacts, Mermaid design, capstone architecture)
- `prompt-spec.md`
- `tool-schema.json`
- `eval-dataset.csv`
- `eval-report.md`
- `security-checklist.md`
- `technical-design.md`
- `progress.json`
- `portfolio.json`

Missing artifacts are explicitly noted as not yet generated. The Python prototype download fetches `/labs/ch09/simulate.py` (the actual local simulation code) and is named `afterschool_ai_os_simulation.py`. All exports are generated client-side; no server-side user data is stored.

## 13. Testing architecture

- `tests/unit.test.mjs`: pure progress rules.
- `tests/data.test.mjs`: curriculum structure, references, card/glossary coverage, source file existence.
- `tests/labs.test.mjs`: all Python simulations, defaults, unsafe cases, determinism.
- `tests/e2e.test.mjs`: real Chrome Playwright; covers onboarding, Ch00 full flow, refresh, next chapter, hints/solution/Tutor, all ten chapters, 3 viewports, library views, downloads, modes, reset, no external requests, no-key boundaries.
- `tests/e2e-helpers.mjs`: reusable browser solvers that derive answers from curriculum data where practical.
- `scripts/verify.sh --full`: runs static syntax, Node tests, and the browser suite; writes `tests/evidence/summary.json`.

## 14. Adding features safely

- Add chapter data first; treat UI as a renderer of data.
- Add content source and commit; never claim official status for invented text.
- If adding a skill, update the `SKILLS` catalog and diagnostic/review coverage; don't silently create unreferenced skills.
- Add a simulator script before exposing a lab button; register in `labs/manifest.json`.
- If adding an activity type, add a data test and an E2E helper/solver path.
- Keep the no-key path working; changes to mode/API must be tested with the empty-key server.
