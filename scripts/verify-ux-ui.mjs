import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function listTsxFiles(dir) {
  const root = new URL(`../${dir}`, import.meta.url);
  const entries = readdirSync(root);
  const files = [];
  for (const entry of entries) {
    const full = join(root.pathname, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      files.push(...listTsxFiles(`${dir}/${entry}`));
    } else if (entry.endsWith('.tsx')) {
      files.push(`${dir}/${entry}`);
    }
  }
  return files;
}

test('theme bootstrap reads from shared theme tokens', () => {
  const layout = read('app/layout.tsx');
  const themeScript = read('lib/theme-script.ts');

  assert.match(layout, /import \{ buildThemeScript \} from '@\/lib\/theme-script'/);
  assert.match(themeScript, /import \{ themes \} from '@\/lib\/themes'/);
  assert.match(themeScript, /JSON\.stringify\(themes\)/);
  // The serialized tokens must never be able to close the inline script tag.
  assert.match(themeScript, /replace\(\/</);
  // Theme lookup must be own-property guarded against poisoned storage keys.
  assert.match(themeScript, /hasOwnProperty/);
});

test('themes.css declares every token that lib/themes.ts declares', () => {
  // The JS map (inline bootstrap) and the CSS fallback are two sources of
  // truth for the same palette; a token missing from the CSS side renders
  // with an invalid color whenever the bootstrap script cannot run.
  const themesTs = read('lib/themes.ts');
  const themesCss = read('app/styles/themes.css');

  const tokenNames = [...new Set([...themesTs.matchAll(/'(--[a-z-]+)':/g)].map((m) => m[1]))];
  const themeNames = [...themesTs.matchAll(/'([a-z-]+)':\s*\{/g)]
    .map((m) => m[1])
    .filter((name) => !name.startsWith('--'));

  assert.ok(tokenNames.length >= 10, `expected theme tokens, found ${tokenNames.length}`);
  assert.ok(themeNames.length >= 4, `expected theme names, found ${themeNames.length}`);

  for (const theme of themeNames) {
    const blockMatch = themesCss.match(
      new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`),
    );
    assert.ok(blockMatch, `themes.css has no block for ${theme}`);
    for (const token of tokenNames) {
      assert.ok(
        blockMatch[1].includes(`${token}:`),
        `themes.css block for ${theme} is missing ${token}`,
      );
    }
  }
});

test('footer shortcuts match implemented keyboard behavior', () => {
  const home = read('components/HomeClient.tsx');

  assert.doesNotMatch(home, /tab<\/kbd>\s*\+\s*<kbd[^>]*>enter/i);
  assert.match(home, /esc<\/kbd>\s*[^<]*reset/i);
  assert.match(home, /ctrl<\/kbd>\s*\+\s*<kbd[^>]*>k/i);
  assert.match(home, /ctrl<\/kbd>\s*\+\s*<kbd[^>]*>enter/i);
});

test('typing UI exposes the approved shell classes', () => {
  const layoutCss = read('app/styles/layout.css');
  const dialogCss = read('app/styles/dialog.css');
  const home = read('components/HomeClient.tsx');
  const typingTest = read('components/typing/TypingTest.tsx');

  assert.match(layoutCss, /\.app-shell/);
  assert.match(layoutCss, /\.typing-stage/);
  assert.match(read('app/styles/typing.css'), /\.typing-workspace/);
  assert.match(read('app/styles/typing.css'), /\.typing-control-bar/);
  assert.match(dialogCss, /@media \(max-width: 640px\)/);
  assert.match(home, /className="app-shell"/);
  assert.match(typingTest, /typing-workspace/);
});

test('visible action glyphs use react-icons/lu', () => {
  const home = read('components/HomeClient.tsx');

  assert.match(home, /from 'react-icons\/lu'/);
  assert.match(home, /LuHistory/);
  assert.match(home, /LuSettings/);
  assert.match(home, /aria-label="View history"/);
  assert.match(home, /aria-label="Open settings"/);

  const iconFiles = {
    'components/typing/CustomTextInput.tsx': /LuTriangleAlert/,
    'components/results/ResultModal.tsx': /LuClipboardCopy/,
    'components/results/HistoryList.tsx': /LuTrash2/,
    'components/settings/SettingsPanel.tsx': /LuTrash2/,
    'components/results/ResultCard.tsx': /LuTrophy/,
  };

  for (const [path, iconPattern] of Object.entries(iconFiles)) {
    const source = read(path);
    assert.match(source, /from 'react-icons\/lu'/);
    assert.match(source, iconPattern);
  }
});

test('components avoid raw svg and unicode warning glyphs', () => {
  // Icons must come from react-icons so the set stays visually consistent.
  // Data visualizations are the sanctioned exception: a chart is not an icon.
  const svgAllowed = new Set([
    'components/results/GpmChart.tsx',
    'components/results/ProgressChart.tsx',
  ]);
  for (const path of listTsxFiles('components')) {
    const source = read(path);
    if (!svgAllowed.has(path)) {
      assert.doesNotMatch(source, /<svg[\s>]/, `${path} should not contain inline <svg>`);
    }
    assert.doesNotMatch(source, /⚠/, `${path} should not use unicode warning glyph`);
  }
});

test('incorrect grapheme state has non-color affordance', () => {
  const css = read('app/styles/typing.css');
  const renderer = read('components/typing/GraphemeRenderer.tsx');

  assert.match(css, /\.grapheme-incorrect/);
  assert.match(css, /text-decoration/);
  assert.match(renderer, /data-status=\{status\}/);
});

test('monkeytype-inspired typing features are wired', () => {
  const typingTest = read('components/typing/TypingTest.tsx');
  const settingsPanel = read('components/settings/SettingsPanel.tsx');
  const validate = read('lib/validate.ts');

  assert.match(typingTest, /OutOfFocusWarning/);
  assert.match(typingTest, /TimerBar/);
  assert.match(read('components/typing/StatsBar.tsx'), /stats\.accuracy/);
  assert.match(settingsPanel, /showTimerBar/);
  assert.match(settingsPanel, /blindMode/);
  assert.match(validate, /showTimerBar/);
  assert.match(validate, /stopOnError/);
});

test('v2 grapheme labels and legacy score messaging are visible', () => {
  const selector = read('components/typing/ModeSelector.tsx');
  const resultCard = read('components/results/ResultCard.tsx');
  const history = read('components/results/HistoryList.tsx');

  assert.match(selector, /label: 'graphemes'/);
  for (const count of ['25', '50', '100', '200']) {
    assert.match(selector, new RegExp(`label: '${count}'`));
  }
  assert.match(resultCard, /length: 'Graphemes'/);
  assert.match(history, /Legacy scoring/);
  assert.match(history, /metricsVersion/);
});

test('v2 completion preserves raw input and defers IME composition scoring', () => {
  const home = read('components/HomeClient.tsx');
  const typingTest = read('components/typing/TypingTest.tsx');

  assert.match(home, /metricsVersion: data\.metricsVersion/);
  assert.match(home, /rawInput: data\.rawInput/);
  assert.match(typingTest, /CURRENT_METRICS_VERSION/);
  assert.match(typingTest, /nativeEvent\.isComposing/);
  assert.match(typingTest, /rawInput/);
});
