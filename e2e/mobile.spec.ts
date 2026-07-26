import { expect, test } from '@playwright/test';
import { collectPageFailures, setTypingInput } from './helpers';

test('mobile grapheme controls fit without document overflow', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  const dimensions = await page.locator('html').evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1);

  const graphemes = page.getByRole('tab', { name: 'graphemes', exact: true });
  await expect(graphemes).toBeVisible();
  const labelDimensions = await graphemes.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(labelDimensions.scrollWidth).toBeLessThanOrEqual(labelDimensions.clientWidth + 1);

  await graphemes.click();
  await expect(graphemes).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: '200', exact: true })).toBeVisible();
  await expect.poll(async () => page.locator('html').evaluate((element) => (
    element.scrollWidth <= element.clientWidth + 1
  ))).toBe(true);
  expect(failures).toEqual([]);
});

test('tapping the typing surface focuses the input and typing scores', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.locator('.typing-surface').tap();
  await expect(page.locator('textarea[aria-label="Typing input"]')).toBeFocused();

  const targetUnits = page.locator('.typing-line [data-status]');
  const firstTarget = await targetUnits.first().textContent();
  expect(firstTarget).toBeTruthy();
  await setTypingInput(page, firstTarget!);
  await expect(page.locator('.typing-line [data-status="correct"]')).toHaveCount(1);
  expect(failures).toEqual([]);
});
