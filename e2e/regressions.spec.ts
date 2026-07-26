import { expect, test } from '@playwright/test';
import { collectPageFailures, setTypingInput } from './helpers';

async function startCustomTest(page: import('@playwright/test').Page, text: string) {
  await page.getByRole('tab', { name: 'custom', exact: true }).click();
  const customInput = page.getByRole('textbox', { name: 'Khmer text input' });
  await customInput.fill(text);
  await page.getByRole('button', { name: 'Start Test' }).click();
}

test('an in-progress final cluster does not finish the test', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  // Target ends in the multi-codepoint cluster ស្តាំ. Typing its first
  // codepoint used to satisfy the old count-based completion check.
  await startCustomTest(page, 'ក ស្តាំ');
  await setTypingInput(page, 'ក ស');

  await expect(page.locator('.typing-line [data-status="typing"]')).toHaveCount(1);
  const results = page.getByRole('dialog', { name: 'Typing results' });
  await expect(results).not.toBeVisible();

  await setTypingInput(page, 'ក ស្តាំ');
  await expect(results).toBeVisible();
  await expect(results.getByText('100%', { exact: true }).first()).toBeVisible();
  expect(failures).toEqual([]);
});

test('Ctrl+Enter finishes a custom test before the end', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await startCustomTest(page, 'កខ គឃ');
  await setTypingInput(page, 'កខ');

  await page.locator('textarea[aria-label="Typing input"]').press('Control+Enter');
  await expect(page.getByRole('dialog', { name: 'Typing results' })).toBeVisible();
  expect(failures).toEqual([]);
});

test('Retry reruns the same custom text instead of destroying it', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await startCustomTest(page, 'កខ');
  await setTypingInput(page, 'កខ');

  const results = page.getByRole('dialog', { name: 'Typing results' });
  await expect(results).toBeVisible();
  await results.getByRole('button', { name: 'Retry' }).click();
  await expect(results).not.toBeVisible();

  // Same two clusters are back, reset to pending — not the paste form and
  // not freshly loaded text.
  const clusters = page.locator('.typing-line [data-status]');
  await expect(clusters).toHaveCount(2);
  await expect(clusters.first()).toHaveText('ក');
  await expect(page.locator('.typing-line [data-status="pending"]')).toHaveCount(2);
  await expect(page.getByRole('textbox', { name: 'Khmer text input' })).toHaveCount(0);

  await setTypingInput(page, 'កខ');
  await expect(results).toBeVisible();
  expect(failures).toEqual([]);
});

test('theme and settings survive keyboard activation and reload', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.getByRole('button', { name: 'Open settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();

  await settings.getByRole('button', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lotus-light');

  // Keyboard activation emits a click with detail 0 / clientX 0; the panel
  // used to treat that as a backdrop click and close itself.
  const timerBarToggle = page.getByLabel('Timer bar');
  await timerBarToggle.focus();
  await page.keyboard.press('Space');
  await expect(settings).toBeVisible();
  await expect(timerBarToggle).toBeChecked();

  await page.reload({ waitUntil: 'networkidle' });
  // The pre-hydration bootstrap must re-apply the persisted theme.
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'lotus-light');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await expect(page.getByLabel('Timer bar')).toBeChecked();
  expect(failures).toEqual([]);
});

test('time mode auto-completes when the clock runs out', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.clock.install();
  await page.goto('/', { waitUntil: 'networkidle' });

  // Default mode is time / 60s. Typing anything starts the timer.
  const targetUnits = page.locator('.typing-line [data-status]');
  await expect(targetUnits.first()).toBeVisible();
  const firstTarget = await targetUnits.first().textContent();
  await setTypingInput(page, firstTarget!);
  await expect(page.locator('.typing-line [data-status="correct"]')).toHaveCount(1);

  await page.clock.fastForward(61_000);
  await expect(page.getByRole('dialog', { name: 'Typing results' })).toBeVisible();
  expect(failures).toEqual([]);
});

test('a non-Khmer keyboard layout is flagged even when strict mode rejects input', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.addInitScript(() => {
    localStorage.setItem('khmertype_settings', JSON.stringify({ strictMode: true }));
  });
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.locator('.typing-surface').click();
  await page.keyboard.type('hel');

  // Strict mode rejected every keystroke — no accepted input, test never
  // started — yet the user must still learn why nothing is happening.
  const alert = page.getByText('Switch your keyboard to Khmer (NiDA)');
  await expect(alert).toBeVisible();
  await expect(page.locator('textarea[aria-label="Typing input"]')).toHaveValue('');

  // Switching to a Khmer key clears the warning. (Dispatched directly:
  // Playwright's keyboard.type omits keydown for non-US-layout characters,
  // but a real OS Khmer layout always fires keydown with the Khmer key.)
  await page.locator('textarea[aria-label="Typing input"]').evaluate((el) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ក', bubbles: true }));
  });
  await expect(alert).not.toBeVisible();
  expect(failures).toEqual([]);
});

test('a sustained Latin streak escalates to the keyboard help dialog', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.locator('.typing-surface').click();
  await page.keyboard.type('helloworld'); // 10 consecutive Latin letters

  const helpDialog = page.getByRole('dialog', { name: 'Khmer keyboard help' });
  await expect(helpDialog).toBeVisible();
  await expect(helpDialog.getByText('Switch keyboard')).toBeVisible();

  // The first Khmer key while the dialog is open closes it and hands focus
  // back to the typing area.
  await helpDialog.evaluate((el) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ក', bubbles: true }));
  });
  await expect(helpDialog).not.toBeVisible();
  await expect(page.locator('textarea[aria-label="Typing input"]')).toBeFocused();
  expect(failures).toEqual([]);
});
