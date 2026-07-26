// KhmerType editorial vocabulary. The compact list is intentionally curated
// for typing practice instead of being copied from a third-party word corpus.
import type { CorpusEntry } from '@/lib/corpus-metadata';

export const KHMER_VOCAB = {
  everyday: [
    'សប្បាយ', 'ថ្លៃ', 'ថោក', 'លុយ', 'ចាន',
    'សម', 'ឡាន', 'ដើរ', 'ត្រង់', 'បត់',
    'ឆ្វេង', 'ស្តាំ', 'ជិត', 'ឆ្ងាយ', 'ទីនោះ',
    'ទីនេះ', 'អ្វី', 'ថ្ងៃនេះ', 'ស្អែក', 'ម្សិលមិញ',
    'ព្រឹក', 'ល្ងាច', 'យប់', 'ផ្ទះ', 'ផ្សារ',
  ],
  food: [
    'អាហារ', 'ស្ករ', 'ត្រី', 'សាច់', 'ការ៉េម',
    'ទឹក', 'ការ៉ុត', 'ពោត', 'ត្រសក់', 'ម្រេច',
    'ល្ពៅ', 'បាយ', 'មី', 'អំបិល', 'បន្លែ',
    'ផ្លែឈើ', 'ស៊ុត', 'ទឹកដោះគោ', 'កាហ្វេ', 'តែ',
  ],
  school: [
    'ក្រដាស', 'គ្រូ', 'សាលា', 'សរសេរ', 'និយាយ',
    'គិត', 'យល់', 'សៀវភៅ', 'កៅអី', 'តុ',
    'ប៊ិច', 'ខ្មៅដៃ', 'ក្ដារខៀន', 'សិស្ស', 'ថ្នាក់រៀន',
    'មេរៀន', 'កិច្ចការ', 'ប្រឡង', 'អាន', 'គណិតវិទ្យា',
  ],
  animals: [
    'ឆ្មា', 'ឆ្កែ', 'សត្វលា', 'ពពែ', 'សេះ',
    'តោ', 'ពស់', 'ខ្លា', 'មូស', 'ដំរី',
    'គោ', 'ក្របី', 'មាន់', 'ទា', 'ជ្រូក',
    'ស្វា', 'ទន្សាយ', 'ក្រពើ', 'កង្កែប', 'បក្សី',
  ],
  body: [
    'មាត់', 'ភ្នែក', 'មុខ', 'ក្បាល', 'ដៃ',
    'ស្មា', 'ទ្រូង', 'ខ្នង', 'ជើង', 'សក់',
    'ពោះ', 'ត្រចៀក', 'ច្រមុះ', 'ធ្មេញ', 'អណ្តាត',
    'កែងដៃ', 'ជង្គង់', 'ម្រាមដៃ', 'ក្រចក', 'បេះដូង',
  ],
  nature: [
    'ព្រៃ', 'កោះ', 'បឹង', 'មេឃ', 'ភ្នំ',
    'ទន្លេ', 'សមុទ្រ', 'ដី', 'ខ្សាច់', 'ថ្ម',
    'ផ្កា', 'ដើមឈើ', 'ស្មៅ', 'ភ្លៀង', 'ខ្យល់',
    'ពពក', 'ព្រះអាទិត្យ', 'ព្រះចន្ទ', 'ផ្កាយ', 'ទឹកជ្រោះ',
  ],
} as const satisfies Record<string, readonly string[]>;

export type VocabularyCategory = keyof typeof KHMER_VOCAB;

export const VOCAB_ENTRIES: CorpusEntry<VocabularyCategory>[] = Object.entries(KHMER_VOCAB)
  .flatMap(([category, words]) => words.map((text, index) => ({
    id: `word-${category}-${String(index + 1).padStart(2, '0')}`,
    category: category as VocabularyCategory,
    text,
  })));

const ALL_WORDS: string[] = Object.values(KHMER_VOCAB).flat();

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export function getVocabWords(count: number, category?: string): string[] {
  const categoryWords = category && category in KHMER_VOCAB
    ? KHMER_VOCAB[category as keyof typeof KHMER_VOCAB]
    : ALL_WORDS;
  const selected: string[] = [];

  while (selected.length < count) {
    const nextBatch = shuffle(categoryWords);
    if (
      selected.length > 0 &&
      nextBatch.length > 1 &&
      selected[selected.length - 1] === nextBatch[0]
    ) {
      [nextBatch[0], nextBatch[1]] = [nextBatch[1], nextBatch[0]];
    }
    selected.push(...nextBatch);
  }
  return selected.slice(0, count);
}

export function getVocabText(count: number, category?: string): string {
  return getVocabWords(count, category).join(' ');
}
