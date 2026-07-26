import type { TestMode, LengthOption } from '@/types/typing';
import type { PracticeWordCount, PracticeCategory } from '@/types/settings';

let sampleTextsMod: Promise<typeof import('./sample-texts')> | undefined;
let vocabMod: Promise<typeof import('./khmer-vocabulary')> | undefined;

export function preloadTextModules(): void {
  // A failed import must not be cached forever (the rejected promise would
  // make every later load fail and fire unhandled rejections); clear the slot
  // so the next call retries the network.
  sampleTextsMod ??= import('./sample-texts');
  sampleTextsMod.catch(() => {
    sampleTextsMod = undefined;
  });
  vocabMod ??= import('./khmer-vocabulary');
  vocabMod.catch(() => {
    vocabMod = undefined;
  });
}

export interface TextOptions {
  lengthOption: LengthOption;
  practiceWordCount: PracticeWordCount;
  practiceCategory: PracticeCategory;
}

export async function getInitialText(
  mode: TestMode,
  options: TextOptions,
): Promise<string> {
  preloadTextModules();

  if (mode === 'length') {
    const { getTextByGraphemeCount } = await sampleTextsMod!;
    return getTextByGraphemeCount(options.lengthOption);
  }
  if (mode === 'practice') {
    if (options.practiceCategory === 'weak') {
      // Targeted drill over the user's most-missed clusters. Falls back to
      // the full vocabulary when there is not enough replay signal yet.
      const [{ buildWeakPracticeText }, { storage }] = await Promise.all([
        import('./weakness'),
        import('./storage'),
      ]);
      const drill = buildWeakPracticeText(options.practiceWordCount, storage.getResults());
      if (drill) return drill;
      const { getVocabText } = await vocabMod!;
      return getVocabText(options.practiceWordCount);
    }
    const { getVocabText } = await vocabMod!;
    const category = options.practiceCategory === 'all' ? undefined : options.practiceCategory;
    return getVocabText(options.practiceWordCount, category);
  }
  if (mode === 'time') {
    const { getTimedText } = await sampleTextsMod!;
    return getTimedText();
  }
  const { getRandomText } = await sampleTextsMod!;
  return getRandomText();
}
