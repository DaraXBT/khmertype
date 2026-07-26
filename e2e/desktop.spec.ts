import { expect, test } from '@playwright/test';
import { collectPageFailures, seedLearningAids, setTypingInput } from './helpers';

test('2,000-grapheme target stays windowed while advancing', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  const targetUnits = page.locator('.typing-line [data-status]');
  await expect(targetUnits.first()).toBeVisible();
  expect(await targetUnits.count()).toBeLessThanOrEqual(100);
  const renderedPrefix = (await targetUnits.allTextContents()).join('');
  expect(renderedPrefix.length).toBeGreaterThan(0);

  await setTypingInput(page, renderedPrefix);
  await expect(page.locator('.grapheme-collapsed')).toHaveCount(1);
  await expect.poll(() => targetUnits.count()).toBeLessThanOrEqual(100);
  const dimensions = await page.locator('.typing-scroll').evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  expect(dimensions.clientHeight).toBeGreaterThan(0);
  expect(dimensions.scrollHeight).toBeGreaterThanOrEqual(dimensions.clientHeight);
  expect(failures).toEqual([]);
});

test('NiDA guide exposes shortcut, regular-space, and zero-width-space chords', async ({ page }) => {
  const failures = collectPageFailures(page);
  await seedLearningAids(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.getByRole('textbox', { name: 'Khmer text input' }).fill('កាំ \u200bក');
  await page.getByRole('button', { name: 'Start Test' }).click();
  await expect(page.getByLabel('Keys to press for current character')).toBeVisible();
  await expect(page.getByLabel('NiDA Khmer keyboard layout')).toBeVisible();
  await expect(page.locator('.keyboard-space-note')).toContainText('ZWSP');
  await expect(page.locator('.key-badge')).toHaveCount(2);
  await expect(page.locator('.keyboard-key-highlighted[aria-label^="Key K"]')).toHaveCount(1);

  await setTypingInput(page, 'ក');
  await expect(page.locator('.key-badge')).toHaveCount(1);
  await expect(page.locator('.key-badge-mod')).toHaveText('Shift');
  await expect(page.locator('.key-badge-main')).toHaveText('A');
  await expect(page.locator('.keyboard-key-highlighted[aria-label^="Key A"]')).toHaveCount(1);

  await setTypingInput(page, 'កាំ');
  await expect(page.locator('.key-badge-mod')).toHaveText('Shift');
  await expect(page.locator('.key-badge-main')).toHaveText('Space');
  await expect(page.locator('.keyboard-key-highlighted[aria-label^="Key SPACE"]')).toHaveCount(1);

  await setTypingInput(page, 'កាំ ');
  await expect(page.locator('.key-badge-main')).toHaveText('Space');
  await expect(page.locator('.key-badge-mod')).toHaveCount(0);
  await expect(page.locator('.keyboard-key-highlighted[aria-label^="Key SPACE"]')).toHaveCount(1);
  expect(failures).toEqual([]);
});

test('COENG DA target teaches D while equivalent COENG TA input scores correctly', async ({ page }) => {
  const failures = collectPageFailures(page);
  await seedLearningAids(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.getByRole('textbox', { name: 'Khmer text input' }).fill('ណ្ដាំ ក');
  await page.getByRole('button', { name: 'Start Test' }).click();
  await expect(page.locator('.key-badge-main')).toHaveText(['N', 'J', 'D', 'A']);

  await setTypingInput(page, 'ណ្');
  await expect(page.locator('.key-badge-main')).toHaveText(['D', 'A']);

  await setTypingInput(page, 'ណ្ត');
  await expect(page.locator('.key-badge-main')).toHaveText(['A']);

  await setTypingInput(page, 'ណ្តាំ ក');
  const results = page.getByRole('dialog', { name: 'Typing results' });
  await expect(results).toBeVisible();
  await expect(results.locator('.result-primary-value').nth(1)).toHaveText('100%');
  expect(failures).toEqual([]);
});
