'use client';

import { useState, useCallback, useMemo } from 'react';
import { LuTriangleAlert } from 'react-icons/lu';
import { segmentKhmerTargetText } from '@/lib/khmer-segmenter';

interface CustomTextInputProps {
  onSubmit: (text: string) => void;
}

const KHMER_REGEX = /[ក-៿]/;
export const MAX_CUSTOM_GRAPHEMES = 500;

function hasKhmerChars(text: string): boolean {
  return KHMER_REGEX.test(text);
}

export default function CustomTextInput({ onSubmit }: CustomTextInputProps) {
  const [text, setText] = useState('');

  const graphemeCount = useMemo(() => segmentKhmerTargetText(text).length, [text]);
  const overLimit = graphemeCount > MAX_CUSTOM_GRAPHEMES;

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
  }, []);

  const handleSubmit = useCallback(() => {
    const trimmed = text.trim();
    if (trimmed && hasKhmerChars(trimmed) && !overLimit) {
      onSubmit(trimmed);
    }
  }, [text, onSubmit, overLimit]);

  const khmerDetected = hasKhmerChars(text);
  const canSubmit = text.trim().length > 0 && khmerDetected && !overLimit;
  const showWarning = text.trim().length > 0 && !khmerDetected;

  return (
    <div className="custom-text-form">
      <div className="custom-text-wrap">
        <textarea
          value={text}
          onChange={handleChange}
          placeholder="បិទភ្ជាប់អត្ថបទខ្មែររបស់អ្នកនៅទីនេះ…"
          rows={6}
          className="custom-textarea"
          data-invalid={showWarning || overLimit ? 'true' : undefined}
          aria-label="Khmer text input"
          aria-describedby={showWarning || overLimit ? 'khmer-warning' : undefined}
          spellCheck={false}
        />

        <span
          className="custom-char-count"
          aria-live="polite"
          aria-atomic="true"
        >
          {graphemeCount.toLocaleString()} / {MAX_CUSTOM_GRAPHEMES} graphemes
        </span>
      </div>

      {(showWarning || overLimit) && (
        <p
          id="khmer-warning"
          role="alert"
          className="custom-warning"
        >
          <LuTriangleAlert size={16} strokeWidth={2} aria-hidden="true" />
          {overLimit
            ? `Text exceeds the ${MAX_CUSTOM_GRAPHEMES} grapheme limit. Please shorten your text.`
            : 'No Khmer characters detected. Please paste Khmer text (Unicode U+1780–U+17FF).'}
        </p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className={canSubmit ? 'custom-submit btn-primary' : 'custom-submit btn-secondary custom-submit-disabled'}
        aria-disabled={!canSubmit}
      >
        Start Test
      </button>
    </div>
  );
}
