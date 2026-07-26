import { ThemeName, UserSettings } from '@/types/settings';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'khmer-night',
  caretStyle: 'line',
  fontSize: 'md',
  showLiveStats: true,
  soundEnabled: false,
  smoothCaret: true,
  strictMode: false,
  testMode: 'time',
  timeOption: 60,
  lengthOption: 50,
  showKeyGuide: false,
  showKeyboard: false,
  practiceWordCount: 25,
  practiceCategory: 'all',
  showTimerBar: false,
  blindMode: false,
  stopOnError: 'off',
  paceCaret: false,
  indicateTypos: 'underline',
};

export const themes: Record<ThemeName, Record<string, string>> = {
  'khmer-night': {
    '--bg-primary': '#151518',
    '--bg-secondary': '#202024',
    '--bg-card': '#1b1b20',
    '--text-primary': '#ececef',
    '--text-secondary': '#777780',
    '--text-correct': '#4ade80',
    '--text-incorrect': '#ff6b6b',
    '--text-extra': '#d94c4c',
    '--text-pending': '#46464d',
    '--text-current': '#f5f5f6',
    '--caret': '#e2b714',
    '--caret-pace': 'color-mix(in srgb, #e2b714 42%, transparent)',
    '--accent': '#e2b714',
    '--border': '#2a2a30',
    '--border-accent': '#3a3a43',
    '--shadow': '0 24px 70px rgba(0, 0, 0, 0.34)',
  },
  'lotus-light': {
    '--bg-primary': '#f7f3ee',
    '--bg-secondary': '#eee7df',
    '--bg-card': '#fbf8f4',
    '--text-primary': '#2a2420',
    '--text-secondary': '#897a70',
    '--text-correct': '#16a34a',
    '--text-incorrect': '#c23b3b',
    '--text-extra': '#9f2f2f',
    '--text-pending': '#c9beb3',
    '--text-current': '#1f1712',
    '--caret': '#b46116',
    '--caret-pace': 'color-mix(in srgb, #b46116 42%, transparent)',
    '--accent': '#b46116',
    '--border': '#ddd3c9',
    '--border-accent': '#b9a99b',
    '--shadow': '0 24px 70px rgba(80, 57, 36, 0.18)',
  },
  'angkor-stone': {
    '--bg-primary': '#1c1814',
    '--bg-secondary': '#252018',
    '--bg-card': '#2a2318',
    '--text-primary': '#d4c8a8',
    '--text-secondary': '#6b5e44',
    '--text-correct': '#4ade80',
    '--text-incorrect': '#c06050',
    '--text-extra': '#a04030',
    '--text-pending': '#463a28',
    '--text-current': '#f0dfb2',
    '--caret': '#d4a040',
    '--caret-pace': 'color-mix(in srgb, #d4a040 42%, transparent)',
    '--accent': '#b08840',
    '--border': '#302820',
    '--border-accent': '#503c28',
    '--shadow': '0 24px 70px rgba(10, 7, 4, 0.42)',
  },
  'mekong-blue': {
    '--bg-primary': '#0a0f1a',
    '--bg-secondary': '#0f1826',
    '--bg-card': '#141f30',
    '--text-primary': '#dce8f4',
    '--text-secondary': '#637894',
    '--text-correct': '#4ade80',
    '--text-incorrect': '#d06060',
    '--text-extra': '#b04040',
    '--text-pending': '#28384c',
    '--text-current': '#edf7ff',
    '--caret': '#60c0e0',
    '--caret-pace': 'color-mix(in srgb, #60c0e0 42%, transparent)',
    '--accent': '#4080d0',
    '--border': '#1a2840',
    '--border-accent': '#2a4060',
    '--shadow': '0 24px 70px rgba(0, 8, 20, 0.42)',
  },
};

export function applyTheme(theme: ThemeName | string): void {
  if (typeof document === 'undefined') return;
  const resolved = theme in themes ? (theme as ThemeName) : DEFAULT_SETTINGS.theme;
  document.documentElement.setAttribute('data-theme', resolved);
  const vars = themes[resolved];
  for (const [key, value] of Object.entries(vars)) {
    document.documentElement.style.setProperty(key, value);
  }
}
