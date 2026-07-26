import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeSettings, sanitizeTheme } from './validate.ts';

test('sanitizeTheme falls back for invalid theme', () => {
  assert.equal(sanitizeTheme('not-a-theme'), 'khmer-night');
  assert.equal(sanitizeTheme('lotus-light'), 'lotus-light');
});

test('sanitizeSettings rejects invalid fields and keeps valid ones', () => {
  const result = sanitizeSettings({
    theme: 'mekong-blue',
    testMode: 'time',
    timeOption: 60,
    lengthOption: 50,
    strictMode: true,
    fontSize: 'lg',
    caretStyle: 'block',
    showLiveStats: false,
    soundEnabled: false,
    smoothCaret: true,
    showKeyGuide: true,
    showKeyboard: false,
    injected: 'malicious',
  });

  assert.ok(result);
  assert.equal(result.theme, 'mekong-blue');
  assert.equal(result.strictMode, true);
  assert.equal(result.timeOption, 60);
});

test('sanitizeSettings returns null for non-objects', () => {
  assert.equal(sanitizeSettings(null), null);
  assert.equal(sanitizeSettings('bad'), null);
});

test('sanitizeSettings accepts monkeytype-inspired settings', () => {
  const result = sanitizeSettings({
    theme: 'khmer-night',
    testMode: 'time',
    timeOption: 60,
    lengthOption: 50,
    showTimerBar: true,
    blindMode: true,
    stopOnError: 'letter',
    paceCaret: true,
    indicateTypos: 'off',
  });

  assert.ok(result);
  assert.equal(result.showTimerBar, true);
  assert.equal(result.blindMode, true);
  assert.equal(result.stopOnError, 'letter');
  assert.equal(result.paceCaret, true);
  assert.equal(result.indicateTypos, 'off');
});