'use client';

import { TestMode, TimeOption, LengthOption } from '@/types/typing';
import { PracticeWordCount, PracticeCategory } from '@/types/settings';
import { cn } from '@/lib/utils';

interface ModeSelectorProps {
  mode: TestMode;
  time: TimeOption;
  length: LengthOption;
  practiceWordCount: PracticeWordCount;
  practiceCategory: PracticeCategory;
  onModeChange: (mode: TestMode) => void;
  onTimeChange: (time: TimeOption) => void;
  onLengthChange: (length: LengthOption) => void;
  onPracticeWordChange: (count: PracticeWordCount) => void;
  onPracticeCategoryChange: (category: PracticeCategory) => void;
  disabled?: boolean;
}

const TABS: { value: TestMode; label: string }[] = [
  { value: 'time',     label: 'time'     },
  { value: 'length',   label: 'graphemes' },
  { value: 'practice', label: 'practice' },
  { value: 'custom',   label: 'custom'   },
];

const TIME_OPTIONS: { value: TimeOption; label: string }[] = [
  { value: 15,  label: '15'  },
  { value: 30,  label: '30'  },
  { value: 60,  label: '60'  },
  { value: 120, label: '120' },
];

const LENGTH_OPTIONS: { value: LengthOption; label: string }[] = [
  { value: 25,  label: '25'  },
  { value: 50,  label: '50' },
  { value: 100, label: '100' },
  { value: 200, label: '200'  },
];

const PRACTICE_WORD_OPTIONS: { value: PracticeWordCount; label: string }[] = [
  { value: 10, label: '10' },
  { value: 25, label: '25' },
  { value: 50, label: '50' },
];

const PRACTICE_CATEGORIES: { value: PracticeCategory; label: string }[] = [
  { value: 'all', label: 'all' },
  { value: 'weak', label: 'tricky' },
  { value: 'everyday', label: 'daily' },
  { value: 'food', label: 'food' },
  { value: 'school', label: 'school' },
  { value: 'animals', label: 'animals' },
  { value: 'body', label: 'body' },
  { value: 'nature', label: 'nature' },
];

export default function ModeSelector({
  mode,
  time,
  length,
  practiceWordCount,
  practiceCategory,
  onModeChange,
  onTimeChange,
  onLengthChange,
  onPracticeWordChange,
  onPracticeCategoryChange,
  disabled = false,
}: ModeSelectorProps) {
  return (
    <div
      className={cn('typing-control-bar', disabled && 'typing-control-bar-disabled')}
      role="toolbar"
      aria-label="Test options"
      aria-disabled={disabled}
    >
      <div role="tablist" aria-label="Test mode" className="control-tablist">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            disabled={disabled}
            aria-selected={mode === value}
            onClick={() => onModeChange(value)}
            className="control-tab"
          >
            {label}
          </button>
        ))}
      </div>

      {(mode === 'time' || mode === 'length' || mode === 'practice') && (
        <>
          <span className="control-separator" aria-hidden="true" />
          {mode === 'time' && TIME_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-pressed={time === value}
              onClick={() => onTimeChange(value)}
              className="control-tab"
            >
              {label}
            </button>
          ))}
          {mode === 'length' && LENGTH_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-pressed={length === value}
              onClick={() => onLengthChange(value)}
              className="control-tab"
            >
              {label}
            </button>
          ))}
          {mode === 'practice' && (
            <>
              {PRACTICE_WORD_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  aria-pressed={practiceWordCount === value}
                  onClick={() => onPracticeWordChange(value)}
                  className="control-tab"
                >
                  {label}
                </button>
              ))}
              <span className="control-separator" aria-hidden="true" />
              {PRACTICE_CATEGORIES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  aria-pressed={practiceCategory === value}
                  onClick={() => onPracticeCategoryChange(value)}
                  className="control-tab"
                >
                  {label}
                </button>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
