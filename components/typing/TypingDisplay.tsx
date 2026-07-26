'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { GraphemeRenderer } from './GraphemeRenderer';
import { cn } from '@/lib/utils';
import type { GraphemeComparison } from '@/types/typing';
import type { CaretStyle, FontSize, IndicateTypos } from '@/types/settings';

const WINDOW_BEFORE = 30;
const WINDOW_AFTER = 70;
const COLLAPSE_THRESHOLD = 120;
// The caret stays solid while it is travelling and only resumes blinking once
// the typist pauses.
const BLINK_RESUME_MS = 900;
// Line-advance tween duration (monkeytype uses 125ms with a quadratic
// ease-out). The UA's own smooth scrolling is 300-500ms — sluggish next to
// the 110ms caret glide.
const LINE_SCROLL_MS = 125;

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
  /** Bumped on every test reset so the words replay their fade-in. */
  restartEpoch?: number;
}

interface CaretBox {
  x: number;
  y: number;
  w: number;
  h: number;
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
  restartEpoch = 0,
}: TypingDisplayProps) {
  const lineRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<HTMLSpanElement | null>(null);
  const paceTargetRef = useRef<HTMLSpanElement | null>(null);
  const lastRef = useRef<HTMLSpanElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const paceRef = useRef<HTMLSpanElement | null>(null);
  const prevOffsetTopRef = useRef<number>(0);
  const lastCaretPosRef = useRef<CaretBox | null>(null);
  const blinkTimerRef = useRef<number | null>(null);
  const scrollAnimRef = useRef<number | null>(null);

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

  const computeCaretBox = useCallback(
    (span: HTMLElement, lineRect: DOMRect, fontPx: number, atEnd: boolean): CaretBox => {
      const r = span.getBoundingClientRect();
      if (caretStyle === 'block') {
        return {
          x: (atEnd ? r.right : r.left) - lineRect.left,
          y: r.top - lineRect.top,
          w: atEnd ? fontPx * 0.6 : Math.max(r.width, fontPx * 0.28),
          h: r.height,
        };
      }
      if (caretStyle === 'underline') {
        const h = Math.max(2, fontPx * 0.08);
        return {
          x: (atEnd ? r.right : r.left) - lineRect.left,
          y: r.bottom - lineRect.top - h,
          w: atEnd ? fontPx * 0.6 : Math.max(r.width, fontPx * 0.28),
          h,
        };
      }
      const w = Math.max(2.5, fontPx * 0.085);
      return {
        x: (atEnd ? r.right : r.left) - lineRect.left - w / 2,
        y: r.top - lineRect.top,
        w,
        h: r.height,
      };
    },
    [caretStyle],
  );

  const positionCarets = useCallback(() => {
    const line = lineRef.current;
    const caret = caretRef.current;
    if (!line || !caret) return;

    const lineRect = line.getBoundingClientRect();
    const fontPx = parseFloat(getComputedStyle(line).fontSize) || 16;

    let span = currentRef.current;
    let atEnd = false;
    if (!span && lastRef.current) {
      span = lastRef.current;
      atEnd = true;
    }

    if (!span || composing) {
      caret.dataset.hidden = 'true';
    } else {
      caret.dataset.hidden = 'false';
      const box = computeCaretBox(span, lineRect, fontPx, atEnd);
      caret.style.width = `${box.w}px`;
      caret.style.height = `${box.h}px`;
      caret.style.transform = `translate(${box.x}px, ${box.y}px)`;

      const prev = lastCaretPosRef.current;
      const moved = prev !== null && (Math.abs(prev.x - box.x) > 0.5 || Math.abs(prev.y - box.y) > 0.5);
      lastCaretPosRef.current = box;
      if (moved) {
        caret.dataset.active = 'true';
        if (blinkTimerRef.current !== null) window.clearTimeout(blinkTimerRef.current);
        blinkTimerRef.current = window.setTimeout(() => {
          if (caretRef.current) caretRef.current.dataset.active = 'false';
        }, BLINK_RESUME_MS);
      }
    }

    const pace = paceRef.current;
    if (pace) {
      const paceSpan = paceTargetRef.current;
      if (!paceSpan || !showPaceCaret || paceIndex === currentIndex) {
        pace.dataset.hidden = 'true';
      } else {
        pace.dataset.hidden = 'false';
        const box = computeCaretBox(paceSpan, lineRect, fontPx, false);
        pace.style.width = `${box.w}px`;
        pace.style.height = `${box.h}px`;
        pace.style.transform = `translate(${box.x}px, ${box.y}px)`;
      }
    }
  }, [composing, computeCaretBox, currentIndex, paceIndex, showPaceCaret]);

  const positionCaretsRef = useRef(positionCarets);
  useEffect(() => {
    positionCaretsRef.current = positionCarets;
  });

  // Position before paint so the caret never flashes at a stale location.
  const prevStartRef = useRef(start);
  useLayoutEffect(() => {
    const windowShifted = prevStartRef.current !== start;
    prevStartRef.current = start;
    const caret = caretRef.current;
    const pace = paceRef.current;
    if (windowShifted && caret) {
      // When the render window slides, every span's rect jumps at once; the
      // caret must jump with the text, not glide across the whole shift.
      caret.style.transition = 'none';
      if (pace) pace.style.transition = 'none';
      positionCarets();
      void caret.offsetWidth;
      caret.style.transition = '';
      if (pace) pace.style.transition = '';
      return;
    }
    positionCarets();
  });

  useEffect(() => {
    const line = lineRef.current;
    if (!line) return;
    const observer = new ResizeObserver(() => positionCaretsRef.current());
    observer.observe(line);
    // Web-font swap changes every glyph advance; re-measure once it settles.
    let cancelled = false;
    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (!cancelled) positionCaretsRef.current();
      }).catch(() => {});
    }
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [restartEpoch]);

  useEffect(() => () => {
    if (blinkTimerRef.current !== null) window.clearTimeout(blinkTimerRef.current);
  }, []);

  // Line advance: a short scrollTop tween of the 3-line viewport. The carets
  // live inside the scrolled content, so they ride along for free.
  useEffect(() => {
    const el = currentRef.current;
    const scroller = scrollRef.current;
    if (!el || !scroller) return;
    if (el.offsetTop === prevOffsetTopRef.current) return;
    prevOffsetTopRef.current = el.offsetTop;

    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    const target = Math.min(
      maxScroll,
      Math.max(0, el.offsetTop - (scroller.clientHeight - el.offsetHeight) / 2),
    );
    if (scrollAnimRef.current !== null) cancelAnimationFrame(scrollAnimRef.current);
    // JS-driven motion is not covered by the CSS reduced-motion kill-switch.
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!smooth || prefersReducedMotion) {
      scroller.scrollTop = target;
      return;
    }
    const from = scroller.scrollTop;
    const begin = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - begin) / LINE_SCROLL_MS);
      scroller.scrollTop = from + (target - from) * (1 - (1 - t) * (1 - t));
      scrollAnimRef.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    scrollAnimRef.current = requestAnimationFrame(step);
  }, [currentIndex, smooth]);

  useEffect(() => () => {
    if (scrollAnimRef.current !== null) cancelAnimationFrame(scrollAnimRef.current);
  }, []);

  return (
    <div
      role="region"
      aria-label="Typing display"
      key={restartEpoch}
      ref={scrollRef}
      className={cn(
        'typing-scroll',
        `typing-text-${fontSize}`,
      )}
    >
      <div ref={lineRef} className="typing-line">
        {collapsedPrefix && (
          <span className="grapheme-collapsed" aria-hidden="true">{collapsedPrefix}</span>
        )}
        {visibleComparisons.map((comp, offset) => {
          const i = start + offset;
          const isLast = offset === visibleComparisons.length - 1;
          const wantsRef = i === currentIndex || i === paceIndex || isLast;
          return (
            <span
              key={`${comp.target}-${i}`}
              ref={wantsRef ? (el) => {
                if (i === currentIndex) currentRef.current = el;
                if (i === paceIndex) paceTargetRef.current = el;
                if (isLast) lastRef.current = el;
              } : undefined}
            >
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
        <span
          ref={caretRef}
          aria-hidden="true"
          data-style={caretStyle}
          data-smooth={smooth ? 'true' : 'false'}
          data-hidden="true"
          className={cn('typing-caret', smooth ? 'caret-smooth-blink' : 'caret-blink')}
        />
        {paceCaret && (
          <span
            ref={paceRef}
            aria-hidden="true"
            data-style={caretStyle}
            data-smooth="true"
            data-hidden="true"
            className="typing-caret typing-caret-pace"
          />
        )}
      </div>
    </div>
  );
}
