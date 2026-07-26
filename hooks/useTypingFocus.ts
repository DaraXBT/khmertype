'use client';

import { useState, useEffect, useCallback, useRef, type RefObject } from 'react';
import type { TestStatus } from '@/types/typing';

// A transient focus loss (dialog closing, tab switch bounce) must not flash
// the blur overlay; the warning appears only after a full second unfocused.
const OUT_OF_FOCUS_DELAY_MS = 1000;

export function useTypingFocus(
  inputRef: RefObject<HTMLTextAreaElement | null>,
  status: TestStatus,
) {
  const [outOfFocus, setOutOfFocus] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const clearPending = () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    if (status !== 'typing') {
      clearPending();
      setOutOfFocus(false);
      return;
    }

    const check = () => {
      const el = inputRef.current;
      const unfocused = Boolean(el && document.activeElement !== el);
      clearPending();
      if (!unfocused) {
        // Refocus recovers instantly and cancels any pending warning.
        setOutOfFocus(false);
        return;
      }
      timeoutRef.current = window.setTimeout(() => {
        timeoutRef.current = null;
        setOutOfFocus(true);
      }, OUT_OF_FOCUS_DELAY_MS);
    };

    check();
    document.addEventListener('focusin', check);
    document.addEventListener('focusout', check);
    return () => {
      clearPending();
      document.removeEventListener('focusin', check);
      document.removeEventListener('focusout', check);
    };
  }, [status, inputRef]);

  const refocus = useCallback(() => {
    inputRef.current?.focus();
  }, [inputRef]);

  return { outOfFocus, refocus };
}
