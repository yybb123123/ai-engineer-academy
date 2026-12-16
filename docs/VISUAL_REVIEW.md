# Visual Review

The design target is **Editorial Comic × Engineering Simulator × Technical Card Game**: warm paper, ink rules, hard offset shadows, halftone texture, a consistent comic cast, technical cards, and visible engineering constraints. It intentionally avoids large purple gradients, glassmorphism, glow borders, generic AI icon walls, and SaaS dashboard styling.

## Reviewed screens

The following real screenshots were inspected after the final browser suite:

- `tests/evidence/welcome-1280.png` — onboarding Welcome, cast, three promises, single Start button.
- `tests/evidence/ch00-story-1280.png` — Story panel 1, character frame and dialogue panel separated; mission rail visible.
- `tests/evidence/ch00-practice-1280.png` — guided Request Composer, right shift brief and hints.
- `tests/evidence/ch00-review-complete-1280.png` — explicit completion summary with what was completed, what was practiced, and next.
- `tests/evidence/home-after-ch00-1280.png` — post-review home, Continue Learning, chapter grid.
- `tests/evidence/home-1280x720.png`, `home-1440x900.png`, `home-1920x1080.png` — home at all target viewports.
- `tests/evidence/practice-1280x720.png`, `practice-1440x900.png`, `practice-1920x1080.png` — Chapter 02 model marketplace practice at all target viewports.
- `tests/evidence/ch01-story-1280.png` — next chapter Story after unlock.
- `tests/evidence/ch09-review-complete-1280.png` — capstone complete and skill map showing level updates.
- `tests/evidence/tutor-1280.png` — Socratic tutor dialog, offline label, one-question style.
- `tests/evidence/portfolio-1280.png` — generated portfolio documents and download actions.
- `tests/evidence/cards-1280.png`, `glossary-1280.png`, `sources-1280.png`, `settings-1280.png`.

## Checks

### Character and dialogue separation

- Story layout uses two grid regions: a bordered figure frame for the character, and a separate `.dialogue-panel`.
- Dialogue, speaker labels, aside text, and mission captions never overlay the portrait.
- Onboarding uses separate framed portraits with captions below; the small "Studio rule" note overlaps the lower edge of a portrait card, not the face or dialogue.

### Layout and overflow

- Browser tests assert `document.documentElement.scrollWidth <= innerWidth` at 1280×720, 1440×900, and 1920×1080 for home, practice, cards, glossary, and sources.
- Card content is not fixed-height; long definitions/limits wrap. Code blocks scroll internally if needed.
- The mission layout keeps the chapter rail, stage region, and shift brief separate. At 1280×720 the main content scrolls within `#stage-content`; the footer Next/Back and shift brief remain reachable outside that scroll region.
- The fixed footer does not overlap panels; it is a flex child below the scrollable stage content.

### Control spacing

- Home at all three targets has no overlapping visible buttons in the automated check.
- The automated suite also checks visible controls have accessible names on Welcome, Story, Home, Portfolio, Practice on three viewports, and Settings.
- Buttons are standard `<button>` / `<a>` elements with visible labels or aria-labels; disabled controls are visibly dimmed and do not pretend to be active.

### Readability and type

- Headlines use a high-contrast serif; labels and code use monospace; body copy uses a sans stack with Chinese fallback fonts.
- Ordinary interface controls are English (Start, Continue, Practice, Challenge, Lab, Review, Run, Next, Back, Submit, Hint).
- Chinese teaching explanations and English technical terms coexist; first mentions such as Context Window（上下文窗口） are bilingual.
- No garbled text was observed in screenshots; Chinese glyphs rendered through the system font stack.

### Information density

- Learn shows one concept card at a time with tabs and a single interactive demonstration below.
- Practice/Challenge show the current task, scenario, interaction, and feedback; the extended brief lives in the right rail.
- Review asks one question at a time before showing results.
- AI Tutor opens a modal instead of crowding the main flow.

## Known visual limitations

- At 1280×720 a long guided step may require scrolling within the stage region; this is intentional for density, not hidden content. The user can still see the task objective and hints in the shift brief.
- There is no audio and no custom icon font; all icons are inline SVG.
- Small mobile layouts are implemented but the visual acceptance here targets 1280–1920 desktop viewports.
- The home "Studio rule" note in onboarding overlaps the bottom of a character card (not face/dialogue) as a deliberate collage element.
