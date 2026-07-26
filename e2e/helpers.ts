import type { Page } from '@playwright/test';

export function collectPageFailures(page: Page): string[] {
  const failures: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => failures.push(`page: ${error.message}`));
  return failures;
}

export async function setTypingInput(page: Page, value: string): Promise<void> {
  await page.locator('textarea[aria-label="Typing input"]').evaluate(
    (element, nextValue) => {
      const textarea = element as HTMLTextAreaElement;
      textarea.value = nextValue;
      textarea.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        data: nextValue,
        inputType: 'insertText',
        isComposing: false,
      }));
    },
    value,
  );
}

export async function beginComposition(page: Page, value: string): Promise<void> {
  await page.locator('textarea[aria-label="Typing input"]').evaluate(
    (element, nextValue) => {
      const textarea = element as HTMLTextAreaElement;
      textarea.dispatchEvent(new CompositionEvent('compositionstart', {
        bubbles: true,
        data: '',
      }));
      textarea.value = nextValue;
      textarea.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        data: nextValue,
        inputType: 'insertCompositionText',
        isComposing: true,
      }));
    },
    value,
  );
}

export async function commitComposition(page: Page, value: string): Promise<void> {
  await page.locator('textarea[aria-label="Typing input"]').evaluate(
    (element, nextValue) => {
      const textarea = element as HTMLTextAreaElement;
      textarea.dispatchEvent(new CompositionEvent('compositionend', {
        bubbles: true,
        data: nextValue,
      }));
      textarea.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        data: nextValue,
        inputType: 'insertText',
        isComposing: false,
      }));
    },
    value,
  );
}

export async function seedLegacyResult(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const legacy = {
      id: 'legacy-time-result',
      timestamp: 1_767_225_600_000,
      stats: {
        gpm: 42,
        wpm: 8.4,
        accuracy: 96,
        consistency: 88,
        duration: 60_000,
        correctGraphemes: 42,
        incorrectGraphemes: 1,
        extraGraphemes: 0,
        totalGraphemes: 43,
        mistakes: 1,
      },
      mode: 'time',
      textSnippet: 'លទ្ធផលចាស់',
      rawInput: 'លទ្ធផលចាស់',
      replay: [{ target: 'ល', typed: 'ល', status: 'correct' }],
      gpmSamples: [40, 42],
    };
    localStorage.setItem('khmertype_results', JSON.stringify([legacy]));
    localStorage.setItem('khmertype_pb', JSON.stringify({ time: legacy }));
  });
}

export async function seedLearningAids(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('khmertype_settings', JSON.stringify({
      testMode: 'custom',
      showKeyGuide: true,
      showKeyboard: true,
    }));
  });
}
