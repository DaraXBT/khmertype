export type TestStatus = 'idle' | 'typing' | 'complete';

export type TestMode = 'time' | 'length' | 'practice' | 'custom';

export type TimeOption = 15 | 30 | 60 | 120;

export type LengthOption = 25 | 50 | 100 | 200;

export type GraphemeStatus = 'pending' | 'correct' | 'incorrect' | 'extra' | 'typing';

export interface GraphemeComparison {
  target: string;
  typed: string | null;
  status: GraphemeStatus;
}

export interface TypingStats {
  gpm: number;
  wpm: number;
  accuracy: number;
  consistency: number;
  duration: number;
  correctGraphemes: number;
  incorrectGraphemes: number;
  extraGraphemes: number;
  totalGraphemes: number;
  mistakes: number;
}
