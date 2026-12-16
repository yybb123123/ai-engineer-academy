# Test Report

**Date:** 2026-12-15 (America/New_York)  
**Machine:** MacBook Air, Apple M1, 8 GB RAM, macOS 26.5.2  
**Runtime:** Node.js v22.22.1, npm 10.9.4, Python 3.8.0, Google Chrome (Playwright `channel: 'chrome'`)  
**Test server:** `http://127.0.0.1:4399`, launched by `tests/e2e.test.mjs` with empty `DEEPSEEK_API_KEY` and `ANTHROPIC_API_KEY` so no-key behavior is tested deliberately.  
**App server:** `http://127.0.0.1:4320`.

No Docker, no database, no cloud, and no local LLM were used. No paid API call was made.

## Mandatory gate

Command actually executed:

```bash
bash scripts/verify.sh --full
```

Result: **exit code 0**, `tests/evidence/summary.json` → `"result": "pass"`.

| Gate step | Command | Result | Evidence |
|---|---|---|---|
| Static syntax | `node --check` over frontend/server/E2E files | exit 0 | `tests/evidence/static.log` |
| Node tests | `npm test` | exit 0; **27/27 pass** | `tests/evidence/tests.log` |
| Browser E2E | `node tests/e2e.test.mjs` | exit 0; **8/8 results pass** | `tests/evidence/e2e-summary.json`, `tests/evidence/e2e.log` |

`npm test` breakdown: **13 unit tests**, **10 data/curriculum tests**, **4 lab simulation tests**.

The full run's E2E duration was about **63 seconds**; the total suite (including unit/data/lab) was longer but still a single short local verification. All evidence is under `tests/evidence/`.

## Browser tests (real Chrome via Playwright)

The E2E suite is `tests/e2e.test.mjs`. It launches Chrome, navigates the real UI, clicks the real controls, uses localStorage, downloads real generated files, and watches console/page errors and external network requests.

### 1. New player → first chapter → refresh → next chapter

Tested in one fresh browser context:

1. Base URL opens Welcome (not a free-exploration dashboard).
2. Profile form accepts name and coding experience.
3. Five-question Skill Check proceeds one question at a time.
4. Starting skill map appears; “Not sure” is available.
5. Interactive Tutorial: click System Prompt, click User Message, select server-side key location, then Begin Mission 00.
6. Chapter 00 Story: all 4 comic panels and Accept mission.
7. Learn: all 11 concept cards and the Request X-Ray interaction, then Finish Learn.
8. Practice: Request Composer solved interactively.
9. Challenge: Harborlight Library code puzzle reordered and both fixes selected.
10. Lab: local Python simulation actually called `POST /api/lab/run`; artifact recorded.
11. Review: both knowledge-check questions answered through the UI; skill map updated.
12. Refresh: route, completion state, and enabled Next survived.
13. Home → Continue Learning opened Chapter 01 Story (next unlocked chapter).
14. Sources modal opened from the chapter header and contained official repository/file links.
15. Portfolio downloaded JSON, CSV, and Python simulation files; the JSON contained the real recorded artifacts.

**Result:** PASS (10.3 s in the final full run).

### 2. Hints, solution gate, Simulation Tutor, API boundary

Seeded at Chapter 01 Practice:

- Revealed all 4 hints; the full-solution control became available only after that.
- Opened the full solution.
- Opened AI Tutor; the Simulation Tutor produced one open question, answered one local user message, and made **zero** `/api/tutor` calls.
- Confirmed no DeepSeek button is shown in Simulation Mode.
- Server no-key DeepSeek request: HTTP **503** with `deepseek_not_configured`.
- Server wrong-mode request (`mode: "simulation"`): HTTP **400** with `deepseek_mode_required`.
- Both boundary probes were executed from Node, not from the page, to avoid false browser console 503/400 messages.

**Result:** PASS.

### 3. All chapters' mandatory loop

The first-run test covers **Chapter 00**. A separate loop covers **Chapters 01–09**. Each chapter is opened with a real browser context whose prior chapters are seeded complete, then the suite really performs:

Story (all panels + Accept) → Learn (all concept cards + the chapter's interaction) → Practice (real solutions through the UI) → Challenge (different scenario/data) → Lab (actual local Python via the server) → Review (all questions + update).

Each chapter's result is checked in localStorage:

- all six stages recorded;
- Review complete;
- completion summary visible;
- Chapter 09 additionally checks the capstone artifact reached the Portfolio and all ten chapters are counted complete.

**Result:** PASS for Chapters 01–09; 42.9 s. Chapter 00 is covered by the first-run test at 10.3 s.

### 4. Library, glossary, sources, 3 viewports

Tested at **1280×720, 1440×900, 1920×1080**:

- Home at each viewport; no horizontal overflow; visible controls have accessible names; no overlapping buttons on Home.
- Chapter 02 Practice at each viewport; no horizontal overflow; accessible names checked; screenshots captured.
- Card Library: 38 cards, category filter works, Memory Cards filter yields 4 cards.
- Glossary: search for "Prompt Injection" finds the Chinese term.
- Sources: page names `cwc-workshops` and links to original repositories.
- Screenshots saved for Home, Practice, Cards, Glossary, Sources at all three viewports.

**Result:** PASS.

### 5. Settings, mode switch, export, reset

- Simulation Mode selected by default.
- DeepSeek Mode button disabled when no key is configured.
- Native Claude Mode can be selected for guidance; badge changes; no Anthropic network call is made.
- Switching back to Simulation Mode works.
- Progress JSON download has the expected filename and contains no API keys.
- Reset opens a confirmation dialog, clears chapters, and returns to Welcome.

**Result:** PASS.

### 6. No external network / no console or page errors

- Requests during the suite: **0** outside the local origin (ignoring `data:`/`blob:` download URLs).
- Console/page errors: **0**.
- Successful `/api/tutor` responses: **0**.
- The empty-key test server's `/api/status` reported `simulation: true, deepseek: false, nativeClaude: false`.

**Result:** PASS.

## Browser screenshots reviewed

Key screenshots in `tests/evidence/`:

- `welcome-1280.png` — onboarding Welcome
- `ch00-story-1280.png` — comic panel with separated illustration and dialogue
- `ch00-practice-1280.png` — guided request composer
- `ch00-review-complete-1280.png` — completion summary with next stage
- `home-after-ch00-1280.png`, `home-1280x720.png`, `home-1440x900.png`, `home-1920x1080.png`
- `practice-1280x720.png`, `practice-1440x900.png`, `practice-1920x1080.png`
- `ch01-story-1280.png`, `ch09-review-complete-1280.png`
- `tutor-1280.png`, `portfolio-1280.png`, `settings-1280.png`, `cards-1280.png`, `glossary-1280.png`, `sources-1280.png`

Visual review notes are in [VISUAL_REVIEW.md](./VISUAL_REVIEW.md).

## Game-Anything and Native experiments not claimed as passed

- `ga doctor .` was executed and its unedited output is at `tests/evidence/ga-doctor.log`. It reports FAIL/PASS lines for Game-Anything-specific workspace/package/browser/skill expectations. This is **not** presented as a passed Game-Anything validation. The technical reason is that this independent app needs its own Node API server and is not a frozen Game-Anything game folder. Its stack and real-browser verification still follow the Game-Anything approach.
- No Native Claude lab was run. No Anthropic request was made. The original notebooks/workshops require their own dependencies and keys; the game shows their source paths, requirements, commands, and not-portable features.
- No live DeepSeek response was tested due to no key and no paid-call permission. The no-key and wrong-mode server boundaries were tested.

## Known test coverage gaps

- Completed stages and in-progress onboarding drafts survive refresh; a currently incomplete *activity widget* restarts after refresh (see LIMITATIONS.md).
- The automated suite exercises all primary stage actions and the critical auxiliary controls (hints, solution, tutor, sources, downloads, mode switch, reset, 3 viewports, no-overflow checks, accessible names on core pages, Home button-overlap check). It does not literally click every optional auxiliary button or every disabled-state control. Visual and manual checks cover those controls; the test report does not claim otherwise.
- No automated VoiceOver/screen-reader session was performed.
