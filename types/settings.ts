import { TestMode, TimeOption, LengthOption } from './typing';

export type ThemeName = 'khmer-night' | 'lotus-light' | 'angkor-stone' | 'mekong-blue';

export type CaretStyle = 'line' | 'block' | 'underline';

export type FontSize = 'sm' | 'md' | 'lg' | 'xl';

export type PracticeWordCount = 10 | 25 | 50;

export type StopOnError = 'off' | 'letter';

export type IndicateTypos = 'off' | 'underline';

export type PracticeCategory =
  | 'all'
  | 'body'
  | 'nature'
  | 'food'
  | 'animals'
  | 'everyday'
  | 'school';

export interface UserSettings {
  theme: ThemeName;
  caretStyle: CaretStyle;
  fontSize: FontSize;
  showLiveStats: boolean;
  soundEnabled: boolean;
  smoothCaret: boolean;
  strictMode: boolean;
  testMode: TestMode;
  timeOption: TimeOption;
  lengthOption: LengthOption;
  showKeyGuide: boolean;
  showKeyboard: boolean;
  practiceWordCount: PracticeWordCount;
  practiceCategory: PracticeCategory;
  showTimerBar: boolean;
  blindMode: boolean;
  stopOnError: StopOnError;
  paceCaret: boolean;
  indicateTypos: IndicateTypos;
}
