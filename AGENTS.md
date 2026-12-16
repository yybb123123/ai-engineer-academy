# AGENTS.md — AI Engineer Academy

This project is independent. The existing `~/Projects/AI-Engineering-Game-Lab` (Game-Anything learning game) is a read-only reference unless the user explicitly asks otherwise. Do not modify or copy from it without attribution.

## 0. Completion gate

- Before saying “complete”, “fixed”, or “verified”, run `bash scripts/verify.sh --full` from this project.
- The command must exit 0 and `tests/evidence/summary.json` must have `"result": "pass"`.
- No verification script = unverified. Do not claim a green check you did not run.
- Do not delete, skip, or weaken tests to make a run pass. If an assertion changes, explain why the old assertion was wrong.
- Real browser/E2E tests are required for UI or flow changes. Source-only build success is not acceptance.
- Use the existing Game-Anything stack conventions (Node 20+, plain ES Modules, Playwright) before introducing frameworks. Do not add Docker, a database, or a local LLM by default.

## 1. Architecture rules

- Frontend: no bundler, no React/Vue, no external fonts or CDN assets.
- Server: `server/server.mjs` uses Node built-ins; bind only to `127.0.0.1`.
- Secrets: API keys live only in server environment variables; no key in source, browser, progress, docs, or Git.
- Do not make external AI API calls on page load or on ordinary clicks.
- Keep all core learning paths usable without an API key.
- Progress is local (`localStorage`) and must survive refresh.
- Curriculum content belongs in `curriculum/*.json`, not hard-coded into UI screens.
- Labs remain local simulation scripts, marked `simulated: true`; native Claude labs require their own Anthropic environment and are not proxied by this app.
- DeepSeek is optional for the Socratic tutor; it is not a replacement for Claude Agent SDK or Managed Agents.

## 2. Content rules

- All learner-facing client, school, student, guardian, staff, model-cost, latency, quality, and benchmark data are fictional teaching values. Label simulation clearly.
- Do not use real children's personal information anywhere.
- Every chapter must keep:
  - all six stages Story → Learn → Practice → Challenge → Lab → Review;
  - distinct Practice and Challenge scenario/data;
  - source provenance (`provenance.refs`) with real file paths and GitHub links;
  - 4 hints and a solution for Practice/Challenge;
  - a real lab reference and a native boundary;
  - a review knowledge check.
- Technical terms first appear with English + Chinese support; ordinary UI controls stay in English. Keep the glossary consistent.
- A Practice or Challenge must not be replaced by a placeholder page or a multiple-choice clone.

## 3. Verification commands

```bash
bash scripts/verify.sh --full      # mandatory completion gate
bash scripts/verify.sh --quick     # static, unit, data, labs only
npm test
npm run test:e2e
node tests/e2e.test.mjs
```

Evidence:

- `tests/evidence/summary.json`
- `tests/evidence/e2e-summary.json`
- `tests/evidence/*.log`
- `tests/evidence/*.png`

When UI changes, inspect the 1280×720, 1440×900, and 1920×1080 screenshots. Check no text overlaps a character face, no overflow, no overlapping controls, and no blank screens.

## 4. Project layout and data ownership

- `curriculum/chapters/chXX.json`: one chapter each.
- `curriculum/*.json`: cards, glossary, diagnostic, tutorial, sources.
- `public/js/progress.js`: pure learning-progress rules; no DOM/localStorage imports. Unit tests cover it.
- `public/js/app.js`: routing, persistence, modal/tutor, mode settings.
- `public/js/mission.js`: mission shell and stage dispatch.
- `public/js/activities-*.js`: task renderers.
- `public/js/learn.js`: Learn interactive renderers.
- `public/js/portfolio.js`: generated downloads from real progress.
- `labs/chXX/simulate.py`: local simulation; `labs/manifest.json` allowlist.
- `tests/e2e-helpers.mjs`: real browser solvers; keep them in sync with activity changes.

## 5. Modes and APIs

- `GET /api/health` — local health.
- `GET /api/status` — mode availability booleans only; never key values.
- `POST /api/lab/run` — simulation only; labId allowlist; 10s timeout; no API keys passed to Python.
- `POST /api/tutor` — only when `mode === "deepseek"`, only with explicit user consent in UI; server enforces key presence and rate limiting.
- Native Claude is reference-only outside this app. Do not add Anthropic proxying without an explicit product decision.

## 6. Extending with a new chapter

1. Add source metadata in `curriculum/sources.json`.
2. Add chapter JSON with full provenance and all six stages.
3. Add the chapter ID to `CHAPTER_IDS` in `public/js/progress.js`; add any new skills to `SKILLS`.
4. Add simulation lab + manifest row.
5. Add data/lab tests and a real browser flow solver.
6. Regenerate docs: `node scripts/export_docs.mjs`.
7. Run `bash scripts/verify.sh --full` and keep the evidence.

## 7. Safety and privacy

- No real API keys in this repository; `.env` is ignored.
- No real learner/school/child records; all sample data is fictional.
- Do not enable public deployment, cloud calls, or paid API usage without the user's explicit permission.
- The test server is started with empty DeepSeek/Anthropic env values to verify no-key behavior. Do not perform paid API calls during tests.
