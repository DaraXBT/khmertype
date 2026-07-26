'use client';

import { useState, useEffect, useCallback, type RefObject } from 'react';
import type { TestStatus } from '@/types/typing';

export function useTypingFocus(
  inputRef: RefObject<HTMLTextAreaElement | null>,
  status: TestStatus,
) {
  const [outOfFocus, setOutOfFocus] = useState(false);

  useEffect(() => {
    if (status !== 'typing') {
      setOutOfFocus(false);
      return;
    }

    const check = () => {
      const el = inputRef.current;
      setOutOfFocus(Boolean(el && document.activeElement !== el));
    };

    check();
    document.addEventListener('focusin', check);
    document.addEventListener('focusout', check);
    return () => {
      document.removeEventListener('focusin', check);
      document.removeEventListener('focusout', check);
    };
  }, [status, inputRef]);

  const refocus = useCallback(() => {
    inputRef.current?.focus();
  }, [inputRef]);

  return { outOfFocus, refocus };
}