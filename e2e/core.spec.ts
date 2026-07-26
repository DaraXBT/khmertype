import { expect, test } from '@playwright/test';
import {
  beginComposition,
  collectPageFailures,
  commitComposition,
  seedLegacyResult,
  setTypingInput,
} from './helpers';

test('Khmer IME composition scores only once after commit', async ({ page }) => {
  const failures = collectPageFailures(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await expect(page).toHaveTitle('KhmerType — ការប្រលងវាយអក្សរខ្មែរ');
  await expect(page.locator('html')).toHaveAttribute('lang', 'km');
  await expect(page.getByRole('tab', { name: 'graphemes', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'words', exact: true })).toHaveCount(0);

  const targetUnits = page.locator('.typing-line [data-status]');
  await expect(targetUnits.first()).toBeVisible();
  const firstTarget = await targetUnits.first().textContent();
  expect(firstTarget).toBeTruthy();

  await beginComposition(page, firstTarget!);
  await expect(page.locator('.typing-line [data-status="correct"]')).toHaveCount(0);
  await expect(page.getByRole('toolbar', { name: 'Test options' })).toHaveAttribute(
    'aria-disabled',
    'false',
  );

  await commitComposition(page, firstTarget!);
  await expect(page.locator('.typing-line [data-status="correct"]')).toHaveCount(1);
  await expect(page.locator('textarea[aria-label="Typing input"]')).toHaveValue(firstTarget!);
  await expect(page.getByRole('toolbar', { name: 'Test options' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(failures).toEqual([]);
});

test('raw input and legacy/current scores survive the result flow', async ({ page }) => {
  const failures = collectPageFailures(page);
  await seedLegacyResult(page);
  await page.goto('/', { waitUntil: 'networkidle' });

  await page.getByRole('tab', { name: 'custom', exact: true }).click();
  const customInput = page.getByRole('textbox', { name: 'Khmer text input' });
  await customInput.fill('កខ');
  await page.getByRole('button', { name: 'Start Test' }).click();
  await setTypingInput(page, 'កគ');

  const results = page.getByRole('dialog', { name: 'Typing results' });
  await expect(results).toBeVisible();
  await expect(results.getByText('graphemes / min', { exact: true })).toBeVisible();
  await results.getByRole('button', { name: 'Show details' }).click();
  await expect(results.getByText('Typed input', { exact: true })).toBeVisible();
  await expect(results.locator('.result-raw-input p')).toHaveText('កគ');
  await results.getByRole('button', { name: 'Close results' }).click();
  await expect(results).not.toBeVisible();

  await page.getByRole('button', { name: 'View history' }).click();
  const history = page.getByRole('dialog', { name: 'Typing history' });
  await expect(history).toBeVisible();
  await expect(history.getByText('Best · v3', { exact: true })).toBeVisible();
  await expect(history.getByText('Earlier scoring', { exact: true })).toBeVisible();
  await expect(
    history.getByText('Scores from different metrics versions are not directly comparable.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(history.getByText('Legacy scoring', { exact: true }).first()).toBeVisible();
  expect(failures).toEqual([]);
});
