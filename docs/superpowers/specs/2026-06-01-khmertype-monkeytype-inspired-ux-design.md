# KhmerType Monkeytype-Inspired UX Design

Date: 2026-06-01
Status: Approved for planning

Foundation update (2026-07-16): the former “words” surface is now labeled
“graphemes” and uses numeric 25/50/100/200 Unicode-grapheme options. Scoring is
versioned because this supersedes the earlier heuristic cluster model.

## Direction

KhmerType should feel like a focused typing instrument, not a marketing page or a dashboard. The approved direction is Monkeytype-minimal with KhmerType character: keyboard-first, centered, quiet, fast, and sparse, with Khmer-specific typography, spacing, and feedback details that make it feel purpose-built for Khmer text.

This is an inspiration pass, not a clone. The interface should preserve KhmerType identity, current app features, and Khmer grapheme-aware behavior.

## Goals

- Make the primary typing screen feel polished, calm, and immediately usable.
- Preserve the app's existing typing-first structure and avoid adding unrelated product surfaces.
- Improve visual hierarchy for mode selection, live stats, typing text, restart controls, and footer shortcuts.
- Make settings, history, command menu, custom text, and result states feel consistent with the main surface.
- Keep controls discoverable without crowding the typing area.
- Keep Khmer readability stronger than decorative styling.

## Non-Goals

- Do not add accounts, leaderboards, lessons, online sync, or a full analytics dashboard.
- Do not build a landing page or hero section.
- Do not copy Monkeytype branding, exact visual assets, or exact UI chrome.
- Do not change Khmer segmentation or scoring rules unless a UI behavior exposes a bug.
- Do not introduce server-backed features.

## Experience Model

The main screen has three layers:

1. A compact app shell with brand, history, settings, and command access.
2. A centered typing workspace with mode controls, live stats, large Khmer text, caret feedback, and restart action.
3. Lightweight supporting chrome for keyboard hints and modal workflows.

The typing workspace remains the visual anchor. Everything else should be muted until needed.

## Main Screen

The header should stay low-height and quiet. KhmerType is the primary label, with the Khmer subtitle kept secondary. Header actions should use consistent icon buttons with hover, focus, and pressed states. Replace the current history/settings text glyphs with deliberate SVG/icon buttons.

The main content should remain centered with a comfortable maximum width. The vertical rhythm should make the mode selector, stats row, text field, and restart button feel like one composed instrument instead of separate fragments.

The footer should remain subtle but more legible than the current near-invisible state. Shortcut hints should be useful without competing with the test, and they must match the actual keyboard behavior.

## Mode Controls

Mode controls should be a compact segmented toolbar:

- Primary modes: time, graphemes, practice, custom.
- Context options: 15/30/60/120 for time; 25/50/100/200 for graphemes.
- Active items use caret/accent color.
- Inactive items use muted text with clear hover and focus feedback.
- While typing, controls remain visibly disabled and do not capture accidental clicks.

Labels should remain short and keyboard-test oriented. Avoid explanatory text in the main surface.

## Typing Area

The typing text should stay containerless and large. Refinement should focus on:

- Stable height so line wrapping and caret movement do not shift surrounding UI.
- Better pending/correct/incorrect/current contrast in each theme.
- Khmer-friendly line height and no negative letter spacing.
- Clear click/focus target without visible boxes around the paragraph.
- Smooth caret motion where enabled, with reduced-motion support.

The textarea remains hidden implementation detail. Visible UI should behave like a focused typing surface.

## Live Stats

Live stats should appear only when useful:

- Idle: reserve enough space to prevent layout jump, but keep content invisible or muted.
- Typing: show timer and live GPM with tabular numbers.
- Complete: hand off to the result modal instead of overloading the main surface.

The timer should be the dominant stat. GPM should be secondary.

## Restart Flow

Restart should remain one icon button below the typing text. It should be discoverable at idle, subdued while typing, and clear after completion. The keyboard flow remains:

- Escape resets current test.
- The displayed Tab/Enter restart hint must either be implemented accurately or removed.
- Command menu keeps a new-test action.

## Result Modal

Results should feel like a compact post-test summary:

- Large GPM and accuracy as primary metrics.
- Consistency, duration, correct, incorrect, extra, and total as secondary metrics.
- Personal best state should be obvious but not flashy.
- Retry/new-test/share actions should be easy to scan.

The modal should visually match the app shell: same tokens, radius discipline, subdued borders, and no nested card clutter.

## History

History should remain a modal or panel, not a full page. It should prioritize scanability:

- Best scores at the top when available.
- Recent tests as compact rows.
- Mode, GPM, accuracy, date, and text snippet visible without heavy cards.
- Empty state stays quiet and useful.

## Settings

Settings should feel like a tool panel:

- Theme choices should use swatches plus labels.
- Font size uses a compact segmented control.
- Caret, live stats, sound, smooth caret, and strict mode controls should use toggles or segmented controls consistent with the app style.
- Settings should not feel more visually prominent than the typing surface.

## Command Menu

The command menu should support fast keyboard workflows:

- Use the existing command menu interaction model; add filtering only if the current component already supports it cleanly.
- Actions grouped by purpose: test, view, theme, settings.
- Shortcuts aligned right.
- Selected row state clearly visible.

The command menu is a power-user surface and can be denser than settings/history.

## Theme System

Keep the four existing themes, but normalize tokens so components behave consistently:

- `khmer-night`: default dark, neutral background, amber caret, balanced correct/incorrect states.
- `lotus-light`: warm light theme, but not washed out.
- `angkor-stone`: earthy dark theme, with sufficient contrast.
- `mekong-blue`: blue dark theme, avoiding one-note blue dominance by preserving neutral text and amber/cyan contrast.

Theme variables should be defined consistently between CSS and runtime theme application to avoid first-paint drift.

## Responsive Behavior

Desktop:

- Centered max-width workspace.
- Header actions right aligned.
- Footer shortcuts visible.
- Typing area uses large text with stable line wrapping.

Mobile:

- Header keeps brand and two essential icon actions.
- Mode controls wrap cleanly or become two-row compact controls.
- Typing text size remains readable without horizontal overflow.
- Footer can collapse to fewer hints or hide if space is tight.
- Modals use full-width bottom-safe spacing and no clipped controls.

## Accessibility

- Use semantic buttons for all actions.
- Preserve visible focus states.
- Keep `aria-live` for stats, but avoid noisy updates while idle.
- Respect `prefers-reduced-motion`.
- Maintain sufficient contrast in every theme.
- Do not rely on color alone for incorrect states if a small underline/background treatment is practical without visual clutter.

## Implementation Notes

Follow the existing Next.js App Router and React structure. Before implementation, read the relevant Next.js 16 docs under `node_modules/next/dist/docs/` as required by `AGENTS.md`.

Likely implementation areas:

- `app/page.tsx` for shell spacing and header/footer controls.
- `app/globals.css` and `lib/themes.ts` for token alignment and responsive utilities.
- `components/typing/*` for mode toolbar, stats, typing surface, and restart states.
- `components/results/*` for result/history polish.
- `components/settings/*` for panel consistency.
- `components/ui/*` for shared button/modal/command behavior.

Avoid unrelated refactors. Extract small shared primitives only when they reduce repeated UI behavior in the touched components.

## Verification Plan

- Run `npx tsc --noEmit --pretty false` because the repo does not currently define a typecheck script.
- Attempt `npm run build`; if the sandbox blocks Next.js local behavior, record the blocker and use code-path inspection plus any available non-server checks.
- Verify the main screen, result modal, history, settings, command menu, custom text flow, and mobile layout.
- Check desktop and mobile screenshots if browser access is available.
- Confirm no text overflow, clipped controls, or layout jumps in idle, typing, and complete states.
