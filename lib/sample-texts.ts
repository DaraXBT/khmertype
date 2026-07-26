import { segmentKhmerTargetText } from '@/lib/khmer-segmenter';
import type { CorpusEntry } from '@/lib/corpus-metadata';

export const sampleTexts: Record<string, string[]> = {
  common: [
    'ខ្ញុំចូលចិត្តញ៉ាំបាយជាមួយគ្រួសារនៅពេលល្ងាច។',
    'សូមជួយខ្ញុំដាក់កាបូបនេះទៅក្នុងឡានផង។',
    'ថ្ងៃនេះអាកាសធាតុត្រជាក់ណាស់ ខ្ញុំត្រូវការអាវក្រណាត់។',
    'គាត់ទៅផ្សារដើម្បីទិញបន្លែសម្រាប់ធ្វើម្ហូបពេលល្ងាច។',
    'ក្មេងៗកំពុងលេងនៅក្នុងសួនច្បារនៅពីមុខផ្ទះ។',
    'ខ្ញុំបានទូរស័ព្ទទៅកាន់មិត្តភក្ដិដើម្បីសួរសុខទុក្ខ។',
    'យើងត្រូវទៅដល់ស្ថានីយ៍រថភ្លើងមុនម៉ោងប្រាំ។',
  ],
  proverbs: [
    'ទឹកលិចត្រីស៊ីស្រមោច ទឹករោតត្រីស៊ីស្រមោច។',
    'បណ្ដាំអ្នកចាស់ ចូរកុំភ្លេចថាដំបូលផ្ទះបានការពារ។',
    'ស្រុកណាមានច្បាប់ ស្រុកនោះមានសន្តិភាព។',
    'ដំណើររបស់ជីវិតដូចជាទឹកទន្លេ ហូរទៅមុខតែម្តង។',
    'កុំទុកការងារថ្ងៃស្អែកសម្រាប់ធ្វើថ្ងៃនេះ។',
    'មនុស្សល្អស្គាល់បានពីទង្វើ មិនមែនពីពាក្យសម្ដី។',
    'ភ្លើងតូចអាចឆេះព្រៃធំបាន ពាក្យតូចអាចបំផ្លាញទំនាក់ទំនងបាន។',
  ],
  news: [
    'រដ្ឋាភិបាលបានប្រកាសគោលនយោបាយថ្មីដើម្បីជំរុញការអភិវឌ្ឍន៍សេដ្ឋកិច្ច។',
    'ក្រុមហ៊ុនបច្ចេកវិទ្យាថ្មីមួយបានបើកការិយាល័យនៅរាជធានីភ្នំពេញ។',
    'អាជ្ញាធរបានចាប់ផ្តើមការសាងសង់ផ្លូវថ្មីភ្ជាប់ខេត្តទាំងពីរ។',
    'ក្រសួងអប់រំបានប្រកាសកម្មវិធីសិក្សាថ្មីសម្រាប់ឆ្នាំសិក្សា។',
    'ប្រជាពលរដ្ឋបានចូលរួមពិធីបុណ្យខ្មែរប្រពៃណីយ៉ាងច្រើនសន្ធឹក។',
    'ក្រុមមន្ត្រីស្នើឱ្យបង្កើតច្បាប់ការពារបរិស្ថានបន្ថែម។',
    'ការប្រកួតកីឡាអន្តរជាតិនឹងប្រព្រឹត្តទៅនៅខេត្តសៀមរាប។',
  ],
  literature: [
    'ព្រះអាទិត្យលិចក្នុងពពកក្រហមផ្កាឈូក ស្រស់ស្អាតដូចពណ៌គំនូររបស់ជំនាញ។',
    'ភ្នំដ៏ស្ងប់ស្ងាត់ត្រូវបានបង្ហោះដោយផ្លាស់ប្តូររដូវ ពណ៌បៃតងប្រែជាលឿង។',
    'សម្លេងភ្លៀងធ្លាក់ចុះលើដំបូលចាស់ ដូចជាបទចម្រៀងបុរាណ។',
    'ស្ទឹងដ៏ស្ងៀមស្ងាត់ហូរកាត់ទីវាលស្រែ បញ្ចុះបញ្ចូលបេះដូង។',
    'ពន្លឺព្រះច័ន្ទចាំងលើដីខ្សាច់ ប្រៀបដូចពណ៌ប្រាក់ស្អុយ។',
    'ក្លិនផ្កាម្លិះផ្សំជាមួយខ្យល់ភ្លៀងពេលល្ងាច ហូរចូលតាមមេបញ្ជាក់។',
    'ព្រៃឈើខៀវស្រងាត់ដូចជាទ្រនាប់ស្តែង លាក់ភូមិតូចក្នុងចំណោមដ្បូង។',
  ],
  beginner: [
    'ខ្ញុំឈ្មោះ សុខា។',
    'សួស្ដី! អ្នកសុខសប្បាយជាទេ?',
    'នេះគឺជាទឹក។',
    'ខ្ញុំរស់នៅភ្នំពេញ។',
    'គាត់ជាគ្រូបង្រៀន។',
    'ខ្ញុំស្រឡាញ់ខ្មែរ។',
    'អ្នកទៅណា?',
  ],
  technology: [
    'កុំព្យូទ័រថ្មីនេះមានល្បឿនលឿនជាងប្រព័ន្ធចាស់ពីរដង។',
    'ការតភ្ជាប់អ៊ីនធឺណិតតាមទូរស័ព្ទចល័តកំពុងរីកចម្រើនយ៉ាងលឿន។',
    'កម្មវិធីថ្មីនេះអនុញ្ញាតឱ្យអ្នកប្រើប្រាស់ចូលប្រើប្រាស់ទិន្នន័យពីគ្រប់ទីកន្លែង។',
    'បច្ចេកវិជ្ជាបញ្ញាសិប្បនិម្មិតកំពុងផ្លាស់ប្តូរវិស័យអប់រំនៅកម្ពុជា។',
    'ក្រុមហ៊ុនបានដំណើរការប្រព័ន្ធទូទាត់ប្រាក់ឌីជីថលថ្មី។',
    'ការសម្ភាសន៍ការងារតាមអ៊ីនធឺណិតក្លាយជារឿងធម្មតានៅក្នុងបរិបទថ្មី។',
    'ទូរស័ព្ទស្មាតហ្វូនដែលភ្ជាប់ជាមួយបណ្ដាញ ៥ជីអាចផ្ទុកទិន្នន័យបានច្រើនជាងមុន។',
  ],
};

export const CATEGORIES: string[] = Object.keys(sampleTexts);

export type SentenceCategory = keyof typeof sampleTexts;

export const SENTENCE_ENTRIES: CorpusEntry<SentenceCategory>[] = Object.entries(sampleTexts)
  .flatMap(([category, texts]) => texts.map((text, index) => ({
    id: `sentence-${category}-${String(index + 1).padStart(2, '0')}`,
    category: category as SentenceCategory,
    text,
  })));

const ALL_SAMPLE_TEXTS = ([] as string[]).concat(...Object.values(sampleTexts));
export const TIMED_TARGET_GRAPHEME_COUNT = 2000;

/** Build a string whose grapheme count is exactly `count`. */
export function getTextByGraphemeCount(count: number): string {
  if (count <= 0) return '';

  const segments: string[] = [];
  let previousText = '';
  while (segments.length < count) {
    let next = ALL_SAMPLE_TEXTS[Math.floor(Math.random() * ALL_SAMPLE_TEXTS.length)];
    if (ALL_SAMPLE_TEXTS.length > 1 && next === previousText) {
      const currentIndex = ALL_SAMPLE_TEXTS.indexOf(next);
      next = ALL_SAMPLE_TEXTS[(currentIndex + 1) % ALL_SAMPLE_TEXTS.length];
    }
    if (segments.length > 0) segments.push(' ');
    segments.push(...segmentKhmerTargetText(next));
    previousText = next;
  }
  return segments.slice(0, count).join('');
}

/** Build a long, bounded target so timed tests cannot run out of text. */
export function getTimedText(count = TIMED_TARGET_GRAPHEME_COUNT): string {
  return getTextByGraphemeCount(count);
}

export function getRandomText(category = 'common'): string {
  const entries = sampleTexts[category] ?? sampleTexts['common'];
  return entries[Math.floor(Math.random() * entries.length)];
}

export function getTextByLength(target: 'short' | 'medium' | 'long'): string {
  const all = ([] as string[]).concat(...Object.values(sampleTexts));

  if (target === 'short') {
    const short = all.filter((t) => t.length < 60);
    if (short.length > 0) return short[Math.floor(Math.random() * short.length)];
  }

  if (target === 'medium') {
    const medium = all.filter((t) => t.length >= 60 && t.length <= 100);
    if (medium.length > 0) return medium[Math.floor(Math.random() * medium.length)];
  }

  if (target === 'long') {
    const long = all.filter((t) => t.length > 100);
    if (long.length > 0) return long[Math.floor(Math.random() * long.length)];
    // Combine two entries if no single entry is long enough
    const base = all[Math.floor(Math.random() * all.length)];
    const extra = all[Math.floor(Math.random() * all.length)];
    return base + ' ' + extra;
  }

  return getRandomText();
}
