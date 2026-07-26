# KhmerType UX UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the approved Monkeytype-inspired KhmerType UX pass while preserving Khmer-specific typing behavior.

**Architecture:** Keep the current Next.js App Router structure and improve the existing UI in place. Use shared theme tokens, CSS utilities, and small focused component refinements rather than replacing the app with a new design system.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS utilities, native `dialog`, Node test runner for source-level UX checks.

---

## File Structure

- Create: `scripts/verify-ux-ui.mjs` - source-level regression checks for the UX pass.
- Modify: `package.json` - add `check:ux` script.
- Modify: `app/globals.css` - theme tokens, app shell utilities, responsive typing utilities, dialog polish, reduced motion.
- Modify: `lib/themes.ts` - runtime theme tokens matching CSS first paint.
- Modify: `app/layout.tsx` - generate the bootstrap theme script from shared theme tokens.
- Modify: `app/page.tsx` - app shell, header icons, footer shortcut truthfulness, command item grouping labels.
- Modify: `components/typing/ModeSelector.tsx` - compact segmented toolbar.
- Modify: `components/typing/StatsBar.tsx` - reserved live stat rhythm.
- Modify: `components/typing/TypingDisplay.tsx` - stable typing surface and focus affordance.
- Modify: `components/typing/Caret.tsx` - refined caret geometry.
- Modify: `components/typing/GraphemeRenderer.tsx` - incorrect-state affordance beyond color.
- Modify: `components/typing/TypingTest.tsx` - layout rhythm, restart state, accurate keyboard handling.
- Modify: `components/typing/CustomTextInput.tsx` - custom text surface styling.
- Modify: `components/results/ResultModal.tsx` - compact result modal shell.
- Modify: `components/results/ResultCard.tsx` - scan-friendly result summary.
- Modify: `components/results/HistoryList.tsx` - compact history rows and best-score summary.
- Modify: `components/settings/SettingsPanel.tsx` - cohesive tool panel styling.
- Modify: `components/settings/ThemeToggle.tsx` - theme swatches.
- Modify: `components/settings/FontSizeControl.tsx` - compact segmented font control.
- Modify: `components/ui/Toggle.tsx` - use existing theme variables correctly.
- Modify: `components/ui/CommandMenu.tsx` - command palette tokens and selected row styling.

## Task 1: Add UX Regression Checks

**Files:**
- Create: `scripts/verify-ux-ui.mjs`
- Modify: `package.json`

- [ ] **Step 1: Write the failing UX source check**

Create `scripts/verify-ux-ui.mjs` with Node's built-in test runner assertions:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('theme bootstrap reads from shared theme tokens', () => {
  const layout = read('app/layout.tsx');
  assert.match(layout, /import \\{ themes \\} from '@\\/lib\\/themes'/);
  assert.match(layout, /JSON\\.stringify\\(themes\\)/);
});

test('footer shortcuts match implemented keyboard behavior', () => {
  const page = read('app/page.tsx');
  assert.doesNotMatch(page, /tab<\\/kbd>\\s*\\+\\s*<kbd[^>]*>enter/i);
  assert.match(page, /esc<\\/kbd>\\s*[^<]*reset/i);
  assert.match(page, /ctrl<\\/kbd>\\s*\\+\\s*<kbd[^>]*>k/i);
});

test('typing UI exposes the approved shell classes', () => {
  const css = read('app/globals.css');
  const page = read('app/page.tsx');
  const typingTest = read('components/typing/TypingTest.tsx');
  assert.match(css, /\\.app-shell/);
  assert.match(css, /\\.typing-workspace/);
  assert.match(css, /\\.typing-control-bar/);
  assert.match(css, /@media \\(max-width: 640px\\)/);
  assert.match(page, /className="app-shell"/);
  assert.match(typingTest, /typing-workspace/);
});

test('visible action glyphs are implemented as svg icons', () => {
  const page = read('app/page.tsx');
  assert.match(page, /aria-label="View history"[\\s\\S]*<svg/);
  assert.match(page, /aria-label="Open settings"[\\s\\S]*<svg/);
});

test('incorrect grapheme state has non-color affordance', () => {
  const css = read('app/globals.css');
  const renderer = read('components/typing/GraphemeRenderer.tsx');
  assert.match(css, /\\.grapheme-incorrect/);
  assert.match(css, /text-decoration/);
  assert.match(renderer, /data-status=\\{status\\}/);
});
```

- [ ] **Step 2: Add the script entry**

Modify `package.json` scripts to include:

```json
"check:ux": "node --test scripts/verify-ux-ui.mjs"
```

- [ ] **Step 3: Run the check to verify RED**

Run:

```bash
npm run check:ux
```

Expected: FAIL because the shared token import, shell classes, SVG buttons, and footer shortcut corrections are not implemented yet.

## Task 2: Normalize Theme Tokens and Global UI Utilities

**Files:**
- Modify: `app/globals.css`
- Modify: `lib/themes.ts`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Align `lib/themes.ts` tokens**

Keep the `themes` object as the runtime source of truth and normalize all four themes to include `--bg-primary`, `--bg-secondary`, `--bg-card`, `--text-primary`, `--text-secondary`, `--text-correct`, `--text-incorrect`, `--text-extra`, `--text-pending`, `--text-current`, `--caret`, `--accent`, `--border`, `--border-accent`, and `--shadow`.

- [ ] **Step 2: Generate theme bootstrap from tokens**

Modify `app/layout.tsx`:

```ts
import { themes } from '@/lib/themes';
```

Then build `themeScript` with:

```ts
const themeScript = `(function(){try{var s=localStorage.getItem('khmertype_settings');var parsed=s?JSON.parse(s):null;var theme=parsed&&parsed.theme?parsed.theme:'khmer-night';var themes=${JSON.stringify(themes)};document.documentElement.setAttribute('data-theme',theme);var vars=themes[theme]||themes['khmer-night'];for(var k in vars){document.documentElement.style.setProperty(k,vars[k]);}}catch(e){}})();`;
```

- [ ] **Step 3: Add global app utilities**

Update `app/globals.css` with `.app-shell`, `.app-header`, `.icon-button`, `.typing-workspace`, `.typing-control-bar`, `.kbd-hint`, improved `dialog`, grapheme state styles, responsive media queries, and reduced-motion rules.

- [ ] **Step 4: Run UX check**

Run:

```bash
npm run check:ux
```

Expected: still FAIL until component classes and icons are implemented.

## Task 3: Refine Main Shell and Typing Workspace

**Files:**
- Modify: `app/page.tsx`
- Modify: `components/typing/ModeSelector.tsx`
- Modify: `components/typing/StatsBar.tsx`
- Modify: `components/typing/TypingDisplay.tsx`
- Modify: `components/typing/Caret.tsx`
- Modify: `components/typing/GraphemeRenderer.tsx`
- Modify: `components/typing/TypingTest.tsx`
- Modify: `components/typing/CustomTextInput.tsx`

- [ ] **Step 1: Update app shell**

Use `className="app-shell"` on the root, SVG icons for history/settings, and truthful footer hints: Escape reset, Ctrl+K menu, click text to focus.

- [ ] **Step 2: Update typing controls**

Use `typing-control-bar` for `ModeSelector`, preserve mode behavior, and make active/inactive/disabled states visually consistent.

- [ ] **Step 3: Update typing display**

Use stable height, responsive font-size utilities, Khmer-friendly line height, and non-color incorrect styling through existing `data-status`.

- [ ] **Step 4: Update restart and custom text flow**

Keep one restart icon button, make its state more discoverable, and style custom text input with the same panel/control tokens.

- [ ] **Step 5: Run UX check**

Run:

```bash
npm run check:ux
```

Expected: PASS for shell, footer, icon, typing, and grapheme assertions if Task 2 and Task 3 are complete.

## Task 4: Refine Modals, Panels, and Command Menu

**Files:**
- Modify: `components/results/ResultModal.tsx`
- Modify: `components/results/ResultCard.tsx`
- Modify: `components/results/HistoryList.tsx`
- Modify: `components/settings/SettingsPanel.tsx`
- Modify: `components/settings/ThemeToggle.tsx`
- Modify: `components/settings/FontSizeControl.tsx`
- Modify: `components/ui/Toggle.tsx`
- Modify: `components/ui/CommandMenu.tsx`

- [ ] **Step 1: Result modal**

Keep native dialog behavior, use compact result summary hierarchy, clear personal best state, and three readable actions: Retry, New Test, Share.

- [ ] **Step 2: History panel**

Show a compact best-score summary when history exists, then recent rows with GPM, accuracy, mode, date, and snippet when available.

- [ ] **Step 3: Settings panel**

Make themes swatch-led, font size segmented, caret style segmented, toggles token-consistent, and clear data action subdued.

- [ ] **Step 4: Command menu**

Use current command filtering, theme variables, keyboard focus, and hover/selected row styling without inline mouse mutation.

- [ ] **Step 5: Run UX check**

Run:

```bash
npm run check:ux
```

Expected: PASS.

## Task 5: Full Verification

**Files:**
- No source changes expected unless verification finds defects.

- [ ] **Step 1: Type check**

Run:

```bash
npx tsc --noEmit --pretty false
```

Expected: exit 0.

- [ ] **Step 2: UX source check**

Run:

```bash
npm run check:ux
```

Expected: exit 0.

- [ ] **Step 3: Production build**

Run:

```bash
npm run build
```

Expected: exit 0, unless network/font/build environment fails. If it fails, record exact error and separate source errors from environment errors.

- [ ] **Step 4: Browser verification**

Run the app with:

```bash
npm run dev
```

Open the local URL if the server starts. Verify desktop and mobile widths for main typing, settings, history, result modal, command menu, and custom text. If local listen is blocked, record the exact error and rely on completed checks plus code-path inspection.
