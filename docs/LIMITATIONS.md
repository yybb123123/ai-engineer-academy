# Limitations and Unfinished Boundaries

This file records what is not done or not proven. It is part of the delivery, not a footnote. Nothing here should be presented as complete.

## 1. DeepSeek Mode is intentionally limited and was not live-tested

- **Implemented:** optional Socratic AI Tutor in the UI, server proxy, key availability boolean, user consent checkbox, rate limit, timeout, source boundaries.
- **Not implemented:** DeepSeek-based dynamic lab execution, open-ended rubric grading for all review answers, automatic adaptive tutoring suggestions, or a full compatible-experiment suite.
- **Not verified live:** the delivery environment had no DeepSeek key and no authorization for a paid API call. We verified:
  - Simulation Mode has no external requests;
  - the server rejects a DeepSeek tutor request with 503 when no key is configured;
  - Simulation Mode requests are rejected with 400 by the tutor endpoint;
  - the browser never calls the tutor API during normal flow.
- The UI correctly labels DeepSeek as a tutor, not as Claude. DeepSeek is not claimed to replicate Claude Agent SDK or Managed Agents.

## 2. Native Claude experiments are not runnable inside this app

- No Anthropic request proxy exists.
- Agent SDK, Managed Agents, Files API / code execution, memory tool beta, context editing beta, and security-review workflows are references with original requirements, paths, and commands only.
- Running any original Anthropic experiment requires the user's own Anthropic environment and explicit permission for any paid API usage.
- Lab simulations are provider-neutral teaching code. They do not reproduce real model inference or Anthropic platform behavior.

## 3. Game-Anything CLI integration is partial

- The app uses Game-Anything's technical conventions (Node 20+, plain ES Modules, no bundler, local-first, Playwright) and does not modify the existing Game-Anything checkout.
- The current Game-Anything CLI's `ga serve` / `ga validate` flow is designed around a differently shaped game package and does not mount this app's Node APIs (`/api/lab/run`, `/api/status`, `/api/tutor`).
- `ga doctor .` was run and its actual output is saved in `tests/evidence/ga-doctor.log`. It reports failures for a local Game-Anything package, Playwright Chromium cache, and host skill/entry-file expectations. It does not mean this app's browser verification passed; it means those GA-managed pieces are not installed/configured in this independent project.
- Therefore `ga validate` was not used as the acceptance gate. The real Chrome/Playwright suite is the gate.

## 4. In-progress task state is not fully persisted

- Completed stages, hints used, solution-shown state, artifacts, skill evidence, onboarding profile/diagnostic/tutorial progress, and settings persist in `localStorage`.
- If the browser is refreshed **in the middle of an unfinished activity** (before completion), that activity's transient clicks/selections restart. Its already-revealed hints and any completed previous stages remain saved.
- The Q&A and challenge data are structured so that a restart is always possible, but per-widget draft serialization was not implemented for all 14 activities.

## 5. Adaptive difficulty is evidence-driven but not generative

- The system changes hints, independence evidence, skill levels, review scheduling, and the next recommended action.
- It does not generate new variant tasks at runtime based on an error taxonomy. Error handling is deterministic feedback embedded in each activity's data.
- A full error-type classifier and an instructor dashboard for error trends are not implemented.
- The offline tutor is a deterministic Socratic script (heuristic), not a semantic answer grader. It asks one main question and uses the current chapter/stage context.

## 6. The Afterschool AI OS is a teaching prototype

- The capstone's operations console is a working local simulation over fully fictional records. It demonstrates enrollment checks, parent-message approval, schedule conflict resolution, compliance reminder selection, document redaction, deterministic evaluation, and security validation.
- It is not a production student information system. It has no authentication server, multi-tenant isolation, real database, encryption at rest, backups, audit tamper-evidence, legal review, or real school integration.
- No real child's personal information is used; do not enter any.
- The exported Python prototype is the local readiness simulation (`labs/ch09/simulate.py`), not a deployed school platform.

## 7. Environment and dependency limits

- Needs Node.js ≥ 20.10 and Python 3.8+ (local labs). Browser UI tests need Google Chrome and the dev-only Playwright package.
- No Docker. No cloud database. No paid database. No local LLM.
- The course source checkouts are optional and not committed; `scripts/fetch_sources.sh` re-fetches pinned commits. Without them, Source links in the app still work but the source file existence checks in data tests will fail.
- No audio, voice, multiplayer, mobile-native app, or public deployment. The responsive layout is tested at the three desktop target viewports; small mobile layouts are implemented but not part of the acceptance screenshots.
- The UI uses inline `style` attributes for dynamic widths/category colors, so CSP allows inline styles (scripts stay self-only).

## 8. Source and license constraints

- `anthropics/courses` is CC-BY-NC-4.0; the adaptation must remain non-commercial.
- Official workshop contents are not maintained by Anthropic and are not endorsed as training products.
- Source fidelity is limited by the inspected commit snapshots. Upstream materials may change; see `SOURCE_MAP.md` for pinned commits.
- Official lab code often requires Anthropic-specific APIs; all migrations that cannot be directly performed are listed in each chapter's `lab.native.notPortable` and the SOURCE_MAP.

## 9. Minor product gaps

- No cloud sync/import of another learner's progress; only local progress download and reset are implemented.
- No search across chapter content; the glossary has search and the card library has category filters.
- No dedicated “compare all models” chart in the simulation; the marketplace and lab show their simulated metrics in tables/bars.
- No formal accessibility audit with a screen reader; the app uses semantic buttons, focus styles, accessible names, keyboard-native controls, and basic dialog focus trapping. This has been tested with browser automation for names/overlap, not with VoiceOver.
- Source modal links open GitHub; the app does not mirror upstream repositories for offline reading.
