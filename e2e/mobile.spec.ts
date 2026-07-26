import { expect, test } from '@playwright/test';
import { collectPageFailures } from './helpers';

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
