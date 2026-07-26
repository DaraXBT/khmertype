'use client';

import { useEffect, useMemo, useRef } from 'react';
import { GraphemeRenderer } from './GraphemeRenderer';
import { Caret } from './Caret';
import { cn } from '@/lib/utils';
import type { GraphemeComparison } from '@/types/typing';
import type { CaretStyle, FontSize, IndicateTypos } from '@/types/settings';

const WINDOW_BEFORE = 30;
const WINDOW_AFTER = 70;
const COLLAPSE_THRESHOLD = 120;

interface TypingDisplayProps {
  comparisons: GraphemeComparison[];
  currentIndex: number;
  caretStyle: CaretStyle;
  fontSize: FontSize;
  composing: boolean;
  smooth: boolean;
  blindMode?: boolean;
  indicateTypos?: IndicateTypos;
  paceCaret?: boolean;
  paceIndex?: number;
}

export function TypingDisplay({
  comparisons,
  currentIndex,
  caretStyle,
  fontSize,
  composing,
  smooth,
  blindMode = false,
  indicateTypos = 'underline',
  paceCaret = false,
  paceIndex = 0,
}: TypingDisplayProps) {
  const currentRef = useRef<HTMLSpanElement>(null);
  const paceRef = useRef<HTMLSpanElement>(null);
  const prevOffsetTopRef = useRef<number>(0);

  const { start, end, collapsedPrefix } = useMemo(() => {
    if (comparisons.length <= COLLAPSE_THRESHOLD) {
      return { start: 0, end: comparisons.length, collapsedPrefix: '' };
    }

    const windowStart = Math.max(0, currentIndex - WINDOW_BEFORE);
    const windowEnd = Math.min(comparisons.length, currentIndex + WINDOW_AFTER);
    const prefix = comparisons
      .slice(0, windowStart)
      .map((c) => c.target || c.typed || '')
      .join('');

    return { start: windowStart, end: windowEnd, collapsedPrefix: prefix };
  }, [comparisons, currentIndex]);

  const visibleComparisons = comparisons.slice(start, end);
  const showPaceCaret = paceCaret && paceIndex >= 0 && paceIndex < comparisons.length;

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = smooth && !prefersReducedMotion ? 'smooth' : 'auto';

    if (currentRef.current) {
      const offsetTop = currentRef.current.offsetTop;
      if (offsetTop !== prevOffsetTopRef.current) {
        currentRef.current.scrollIntoView({
          block: 'center',
          behavior,
        });
        prevOffsetTopRef.current = offsetTop;
      }
    }
  }, [currentIndex, smooth]);

  return (
    <div
      role="region"
      aria-label="Typing display"
      className={cn(
        'typing-scroll',
        `typing-text-${fontSize}`,
      )}
    >
      <div className="typing-line">
        {collapsedPrefix && (
          <span className="grapheme-collapsed" aria-hidden="true">{collapsedPrefix}</span>
        )}
        {visibleComparisons.map((comp, offset) => {
          const i = start + offset;
          return (
            <span
              key={`${comp.target}-${i}`}
              ref={i === currentIndex ? currentRef : (i === paceIndex ? paceRef : undefined)}
            >
              {showPaceCaret && i === paceIndex && i !== currentIndex && (
                <Caret style={caretStyle} smooth={smooth} variant="pace" />
              )}
              {i === currentIndex && !composing && (
                <Caret style={caretStyle} smooth={smooth} />
              )}
              <GraphemeRenderer
                grapheme={comp.target || comp.typed || ''}
                status={comp.status}
                isCurrent={i === currentIndex}
                typed={comp.typed}
                blindMode={blindMode}
                indicateTypos={indicateTypos}
              />
            </span>
          );
        })}
        {currentIndex >= comparisons.length && (
          <Caret style={caretStyle} smooth={smooth} />
        )}
      </div>
    </div>
  );
}