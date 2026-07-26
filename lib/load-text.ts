import type { TestMode, LengthOption } from '@/types/typing';
import type { PracticeWordCount, PracticeCategory } from '@/types/settings';

let sampleTextsMod: Promise<typeof import('./sample-texts')> | undefined;
let vocabMod: Promise<typeof import('./khmer-vocabulary')> | undefined;

export function preloadTextModules(): void {
  sampleTextsMod ??= import('./sample-texts');
  vocabMod ??= import('./khmer-vocabulary');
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
