'use client';

import {
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import dynamic from 'next/dynamic';
import { TestStatus, TestMode, TimeOption, LengthOption } from '@/types/typing';
import { UserSettings, PracticeWordCount, PracticeCategory } from '@/types/settings';
import type { TestCompletionData } from '@/types/results';
import {
  compareKhmerInput,
  prepareTargetText,
  segmentKhmerTargetText,
  segmentKhmerText,
} from '@/lib/khmer-segmenter';
import { computeStats } from '@/lib/typing-metrics';
import { getInitialText, preloadTextModules, type TextOptions } from '@/lib/load-text';
import { playKeystrokeSound } from '@/lib/sound';
import {
  isTestComplete,
  shouldRejectStopOnError,
  buildReplayFromComparisons,
  computePaceIndex,
  resolveFinalDurationMs,
  nextLatinStreak,
  LATIN_STREAK_ALERT_THRESHOLD,
  LATIN_STREAK_HELP_THRESHOLD,
} from '@/lib/typing-engine';
import { useTypingTimer } from '@/hooks/useTypingTimer';
import { useTypingFocus } from '@/hooks/useTypingFocus';
import { LuRefreshCw } from 'react-icons/lu';
import { formatCountdown, formatTime, cn } from '@/lib/utils';
import { TypingDisplay } from './TypingDisplay';
import StatsBar from './StatsBar';
import TimerBar from './TimerBar';
import OutOfFocusWarning from './OutOfFocusWarning';
import ModeSelector from './ModeSelector';
import CustomTextInput from './CustomTextInput';
import KeyboardAlert from './KeyboardAlert';
import { CURRENT_METRICS_VERSION } from '@/lib/metrics-version';

const KhmerKeyboard = dynamic(
  () => import('@/components/keyboard/KhmerKeyboard'),
  { ssr: false },
);

const KeystrokeHint = dynamic(
  () => import('./KeystrokeHint'),
  { ssr: false },
);

const LayoutHelpDialog = dynamic(
  () => import('./LayoutHelpDialog'),
  { ssr: false },
);

export interface TypingTestControls {
  /** Restart with the same target text (true retry). */
  retryTest: () => void;
  /** Restart with freshly loaded text (same text in custom mode). */
  newTest: () => void;
}

interface TypingTestProps {
  settings: UserSettings;
  onResult?: (data: TestCompletionData) => void;
  onSettingsChange?: (partial: Partial<UserSettings>) => void;
  onFocusReady?: (focus: () => void) => void;
  onControlsReady?: (controls: TypingTestControls) => void;
}

export default function TypingTest({
  settings,
  onResult,
  onSettingsChange,
  onFocusReady,
  onControlsReady,
}: TypingTestProps) {
  const [rawInput, setRawInput] = useState('');
  const [status, setStatus] = useState<TestStatus>('idle');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [mode, setMode] = useState<TestMode>(settings.testMode);
  const [timeOption, setTimeOption] = useState<TimeOption>(settings.timeOption);
  const [lengthOption, setLengthOption] = useState<LengthOption>(settings.lengthOption);
  const [practiceWordCount, setPracticeWordCount] = useState<PracticeWordCount>(settings.practiceWordCount);
  const [practiceCategory, setPracticeCategory] = useState<PracticeCategory>(settings.practiceCategory);
  const [showCustomInput, setShowCustomInput] = useState(settings.testMode === 'custom');
  const [targetText, setTargetText] = useState<string>('');
  const [textLoadFailed, setTextLoadFailed] = useState(false);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [layoutMismatch, setLayoutMismatch] = useState(false);
  const [showLayoutHelp, setShowLayoutHelp] = useState(false);
  const [composing, setComposing] = useState(false);
  const [highlightedKeys, setHighlightedKeys] = useState<Set<string>>(new Set());
  // Bumped on every reset so the words area replays its fade-in.
  const [restartEpoch, setRestartEpoch] = useState(0);

  const hiddenInputRef = useRef<HTMLTextAreaElement>(null);
  const rawInputRef = useRef('');
  const comparisonsRef = useRef<ReturnType<typeof compareKhmerInput>>([]);
  // Baseline for the stop-on-error gate. Updated synchronously on every
  // accepted keystroke because React state (`comparisons`) is one render
  // behind when two input events land in the same task (IME batching).
  const lastComparisonsRef = useRef<ReturnType<typeof compareKhmerInput>>([]);
  const textRequestRef = useRef(0);
  const prevCorrectCountRef = useRef(0);
  const latinStreakRef = useRef(0);

  const textOptions = useMemo<TextOptions>(() => ({
    lengthOption,
    practiceWordCount,
    practiceCategory,
  }), [lengthOption, practiceWordCount, practiceCategory]);

  const targetGraphemes = useMemo(() => segmentKhmerTargetText(targetText), [targetText]);
  const inputGraphemes = useMemo(() => segmentKhmerText(rawInput), [rawInput]);
  const comparisons = useMemo(
    () => compareKhmerInput(targetGraphemes, inputGraphemes),
    [targetGraphemes, inputGraphemes],
  );

  useEffect(() => {
    comparisonsRef.current = comparisons;
  }, [comparisons]);

  const currentIndex = inputGraphemes.length;

  const handleTimeUp = useCallback(() => {
    setEndTime(performance.now());
    setStatus('complete');
  }, []);

  const { timerMs, gpmSamples, resetTimer } = useTypingTimer({
    status,
    startTime,
    mode,
    timeOption,
    comparisonsRef,
    onTimeUp: handleTimeUp,
  });

  const { outOfFocus, refocus } = useTypingFocus(hiddenInputRef, status);

  const stats = useMemo(
    () => computeStats(comparisons, timerMs, gpmSamples),
    [comparisons, timerMs, gpmSamples],
  );

  const paceIndex = useMemo(
    () => computePaceIndex(
      timerMs,
      gpmSamples,
      stats.correctGraphemes,
      targetGraphemes.length,
    ),
    [timerMs, gpmSamples, stats.correctGraphemes, targetGraphemes.length],
  );

  const typingIndex = useMemo(
    () => comparisons.findIndex((c) => c.status === 'typing'),
    [comparisons],
  );
  const currentTargetGrapheme = typingIndex >= 0
    ? (targetGraphemes[typingIndex] ?? '')
    : (targetGraphemes[currentIndex] ?? '');
  const currentTypedPartial = typingIndex >= 0
    ? (comparisons[typingIndex].typed ?? '')
    : '';

  const timerDisplay = useMemo(() => {
    if (mode === 'time') {
      return formatCountdown(Math.max(0, timeOption * 1000 - timerMs));
    }
    return formatTime(timerMs);
  }, [mode, timeOption, timerMs]);

  const timerProgress = mode === 'time' && timeOption > 0
    ? Math.min(1, timerMs / (timeOption * 1000))
    : 0;

  const loadTargetText = useCallback(async (m: TestMode, options: TextOptions) => {
    const requestId = ++textRequestRef.current;
    try {
      const text = await getInitialText(m, options);
      if (requestId === textRequestRef.current) {
        setTargetText(text);
        setTextLoadFailed(false);
      }
    } catch {
      // A chunk 404 after a redeploy or an offline blip must surface a retry
      // affordance, not leave a silent blank test.
      if (requestId === textRequestRef.current) {
        setTextLoadFailed(true);
      }
    }
  }, []);

  const finishTest = useCallback(() => {
    if (status !== 'typing' && status !== 'idle') return;
    if (status === 'idle' && rawInput.length === 0) return;
    if (status === 'idle') setStartTime(performance.now());
    setEndTime(performance.now());
    setStatus('complete');
  }, [status, rawInput.length]);

  const syncTextareaValue = useCallback((value: string) => {
    const el = hiddenInputRef.current;
    if (el && el.value !== value) {
      el.value = value;
    }
  }, []);

  useEffect(() => {
    rawInputRef.current = rawInput;
  }, [rawInput]);

  const resetTypingState = useCallback((nextTarget?: string) => {
    setRawInput('');
    rawInputRef.current = '';
    syncTextareaValue('');
    setAlertDismissed(false);
    setStatus('idle');
    setStartTime(null);
    setEndTime(null);
    // An Escape mid-composition would otherwise leave `composing` latched on
    // and every subsequent input event dropped.
    setComposing(false);
    resetTimer();
    prevCorrectCountRef.current = 0;
    lastComparisonsRef.current = [];
    latinStreakRef.current = 0;
    setLayoutMismatch(false);
    setShowLayoutHelp(false);
    setRestartEpoch((epoch) => epoch + 1);
    if (nextTarget !== undefined) {
      setTargetText(nextTarget);
    }
    // Focus synchronously first: iOS only opens the soft keyboard for focus()
    // calls made inside the user-gesture task, and setTimeout leaves it. The
    // deferred call remains as a fallback for paths where the textarea was
    // momentarily busy (e.g. a dialog still closing).
    hiddenInputRef.current?.focus();
    setTimeout(() => {
      hiddenInputRef.current?.focus();
    }, 0);
  }, [resetTimer, syncTextareaValue]);

  useEffect(() => {
    onFocusReady?.(() => hiddenInputRef.current?.focus());
  }, [onFocusReady]);

  useEffect(() => {
    preloadTextModules();
    if (mode !== 'custom') {
      void loadTargetText(mode, textOptions);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'idle') return;
    // Act only on a genuine divergence between persisted settings and local
    // state (settings panel / command menu changes). Re-running on mere
    // status transitions used to bounce custom mode back to the paste form
    // after every reset and double-load the target text.
    const modeChanged = settings.testMode !== mode;
    const optionsChanged =
      settings.timeOption !== timeOption ||
      settings.lengthOption !== lengthOption ||
      settings.practiceWordCount !== practiceWordCount ||
      settings.practiceCategory !== practiceCategory;
    if (!modeChanged && !optionsChanged) return;

    setMode(settings.testMode);
    setTimeOption(settings.timeOption);
    setLengthOption(settings.lengthOption);
    setPracticeWordCount(settings.practiceWordCount);
    setPracticeCategory(settings.practiceCategory);
    if (modeChanged) {
      setShowCustomInput(settings.testMode === 'custom');
    }
    if (settings.testMode !== 'custom') {
      void loadTargetText(settings.testMode, {
        lengthOption: settings.lengthOption,
        practiceWordCount: settings.practiceWordCount,
        practiceCategory: settings.practiceCategory,
      });
    }
  }, [
    settings.testMode,
    settings.timeOption,
    settings.lengthOption,
    settings.practiceWordCount,
    settings.practiceCategory,
    status,
    mode,
    timeOption,
    lengthOption,
    practiceWordCount,
    practiceCategory,
    loadTargetText,
  ]);

  useEffect(() => {
    if (!settings.showKeyboard || status === 'complete') {
      setHighlightedKeys(new Set());
      return;
    }

    let cancelled = false;
    import('@/lib/khmer-keymap')
      .then(({ clusterToKeySet }) => {
        if (cancelled) return;
        setHighlightedKeys(clusterToKeySet(currentTargetGrapheme, currentTypedPartial));
      })
      .catch(() => {
        // Highlighting is an aid, not a requirement; degrade silently.
        if (!cancelled) setHighlightedKeys(new Set());
      });

    return () => { cancelled = true; };
  }, [settings.showKeyboard, status, currentTargetGrapheme, currentTypedPartial]);

  useEffect(() => {
    if (status !== 'complete') return;
    if (startTime === null) return;
    // A completion with no surviving input (e.g. time-up after deleting
    // everything) is not a result worth recording.
    if (rawInputRef.current.length === 0) return;

    if (settings.soundEnabled) playKeystrokeSound('complete');

    const duration = resolveFinalDurationMs(
      mode,
      timeOption * 1000,
      startTime,
      endTime,
      timerMs,
    );
    const finalStats = computeStats(comparisons, duration, gpmSamples, {
      finalized: true,
      countPendingAsMissed: mode !== 'time',
    });
    onResult?.({
      metricsVersion: CURRENT_METRICS_VERSION,
      stats: finalStats,
      mode,
      text: targetText,
      rawInput: rawInputRef.current,
      replay: buildReplayFromComparisons(comparisons),
      gpmSamples,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const reset = useCallback(() => {
    resetTypingState(mode === 'custom' ? targetText : undefined);
    if (mode !== 'custom') {
      void loadTargetText(mode, textOptions);
    }
  }, [mode, targetText, textOptions, resetTypingState, loadTargetText]);

  const newTest = useCallback(() => {
    resetTypingState(mode === 'custom' ? targetText : undefined);
    if (mode !== 'custom') {
      void loadTargetText(mode, textOptions);
    }
  }, [mode, targetText, textOptions, resetTypingState, loadTargetText]);

  const retryTest = useCallback(() => {
    resetTypingState(targetText);
  }, [resetTypingState, targetText]);

  useEffect(() => {
    onControlsReady?.({ retryTest, newTest });
  }, [onControlsReady, retryTest, newTest]);

  const tryComplete = useCallback(
    (nextComparisons: ReturnType<typeof compareKhmerInput>) => {
      if (mode === 'time') return;
      if (isTestComplete(targetGraphemes.length, nextComparisons)) {
        setEndTime(performance.now());
        setStatus('complete');
      }
    },
    [mode, targetGraphemes.length],
  );

  const handleInput = useCallback(
    (value: string) => {
      if (status === 'complete') {
        syncTextareaValue(rawInputRef.current);
        return;
      }

      // Segment and compare exactly once per keystroke; both the strict-mode
      // and stop-on-error gates reuse this single computation.
      const segments = segmentKhmerText(value);
      const nextComparisons = compareKhmerInput(targetGraphemes, segments);
      const previousValue = rawInputRef.current;
      // A same-length replacement (select-all-and-type, autocorrect) is new
      // text just as much as an append; only pure deletions are exempt from
      // the error gates.
      const isAddition =
        value.length > previousValue.length ||
        (value.length === previousValue.length && value !== previousValue);
      const hasError = nextComparisons.some(
        (c) => c.status === 'incorrect' || c.status === 'extra',
      );

      if (settings.strictMode && isAddition && hasError) {
        syncTextareaValue(previousValue);
        // Rejected input never turns a grapheme red, so the on-screen
        // keyboard is the only place the mistake can be shown.
        window.dispatchEvent(new CustomEvent('khmertype:cluster-error'));
        return;
      }

      if (shouldRejectStopOnError(settings.stopOnError, lastComparisonsRef.current, nextComparisons)) {
        syncTextareaValue(previousValue);
        window.dispatchEvent(new CustomEvent('khmertype:cluster-error'));
        return;
      }

      if (status === 'idle' && value.length > 0) {
        setStartTime(performance.now());
        setStatus('typing');
      }

      const correctCount = nextComparisons.filter((c) => c.status === 'correct').length;
      if (settings.soundEnabled && isAddition) {
        if (hasError) playKeystrokeSound('incorrect');
        else if (correctCount > prevCorrectCountRef.current) playKeystrokeSound('correct');
      }
      prevCorrectCountRef.current = correctCount;

      if (isAddition) {
        const errorCount = nextComparisons.filter(
          (c) => c.status === 'incorrect' || c.status === 'extra',
        ).length;
        const prevErrorCount = lastComparisonsRef.current.filter(
          (c) => c.status === 'incorrect' || c.status === 'extra',
        ).length;
        if (errorCount > prevErrorCount) {
          window.dispatchEvent(new CustomEvent('khmertype:cluster-error'));
        }
      }

      rawInputRef.current = value;
      lastComparisonsRef.current = nextComparisons;
      setRawInput(value);
      tryComplete(nextComparisons);
    },
    [status, settings.strictMode, settings.soundEnabled, settings.stopOnError, targetGraphemes, tryComplete, syncTextareaValue],
  );

  const handleModeChange = useCallback(
    (newMode: TestMode) => {
      setMode(newMode);
      setShowCustomInput(newMode === 'custom');
      onSettingsChange?.({ testMode: newMode });
      if (newMode !== 'custom') {
        resetTypingState();
        void loadTargetText(newMode, textOptions);
      } else {
        resetTypingState('');
      }
    },
    [textOptions, onSettingsChange, resetTypingState, loadTargetText],
  );

  const handleTimeChange = useCallback((t: TimeOption) => {
    setTimeOption(t);
    onSettingsChange?.({ timeOption: t });
    resetTypingState();
    void loadTargetText('time', { ...textOptions, lengthOption });
  }, [lengthOption, textOptions, onSettingsChange, resetTypingState, loadTargetText]);

  const handleLengthChange = useCallback(
    (l: LengthOption) => {
      setLengthOption(l);
      onSettingsChange?.({ lengthOption: l });
      resetTypingState();
      void loadTargetText(mode, { ...textOptions, lengthOption: l });
    },
    [mode, textOptions, onSettingsChange, resetTypingState, loadTargetText],
  );

  const handlePracticeWordChange = useCallback((count: PracticeWordCount) => {
    setPracticeWordCount(count);
    onSettingsChange?.({ practiceWordCount: count });
    resetTypingState();
    void loadTargetText('practice', { ...textOptions, practiceWordCount: count });
  }, [textOptions, onSettingsChange, resetTypingState, loadTargetText]);

  const handlePracticeCategoryChange = useCallback((category: PracticeCategory) => {
    setPracticeCategory(category);
    onSettingsChange?.({ practiceCategory: category });
    resetTypingState();
    void loadTargetText('practice', { ...textOptions, practiceCategory: category });
  }, [textOptions, onSettingsChange, resetTypingState, loadTargetText]);

  const handleCustomSubmit = useCallback((text: string) => {
    const prepared = prepareTargetText(text);
    setTargetText(prepared);
    setShowCustomInput(false);
    resetTypingState(prepared);
  }, [resetTypingState]);

  const handleTextareaInput = useCallback((event: React.FormEvent<HTMLTextAreaElement>) => {
    const nativeEvent = event.nativeEvent as InputEvent;
    if (nativeEvent.isComposing || composing) return;
    handleInput(event.currentTarget.value);
  }, [composing, handleInput]);

  const focusHiddenInput = useCallback(() => {
    hiddenInputRef.current?.focus();
  }, []);

  const restartState = status === 'typing' ? 'typing' : status === 'complete' ? 'complete' : 'idle';

  // Two detection paths: keydown streak (works even when strict mode /
  // stop-on-error reject every wrong-layout keystroke, leaving rawInput
  // empty and status idle) and accepted-input content (covers pasted text
  // and IMEs whose keydown reports 'Process'/'Unidentified').
  const showKeyboardAlert =
    status !== 'complete' &&
    !alertDismissed &&
    (layoutMismatch ||
      (status === 'typing' && rawInput.length >= 3 && !/[ក-៿]/.test(rawInput)));

  return (
    <div className="typing-workspace">
      <ModeSelector
        mode={mode}
        time={timeOption}
        length={lengthOption}
        practiceWordCount={practiceWordCount}
        practiceCategory={practiceCategory}
        onModeChange={handleModeChange}
        onTimeChange={handleTimeChange}
        onLengthChange={handleLengthChange}
        onPracticeWordChange={handlePracticeWordChange}
        onPracticeCategoryChange={handlePracticeCategoryChange}
        disabled={status === 'typing'}
      />

      <TimerBar
        progress={timerProgress}
        visible={settings.showTimerBar && mode === 'time' && status === 'typing'}
      />

      {showCustomInput ? (
        <div className="custom-text-panel">
          <CustomTextInput onSubmit={handleCustomSubmit} />
        </div>
      ) : (
        <>
          <StatsBar
            stats={stats}
            status={status}
            timerDisplay={timerDisplay}
            showLiveStats={settings.showLiveStats}
          />

          {showKeyboardAlert && (
            <KeyboardAlert onDismiss={() => setAlertDismissed(true)} />
          )}

          <LayoutHelpDialog
            open={showLayoutHelp}
            onClose={() => {
              setShowLayoutHelp(false);
              focusHiddenInput();
            }}
          />

          {textLoadFailed && (
            <div className="text-load-error" role="alert">
              <span>Could not load the practice text. Check your connection.</span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void loadTargetText(mode, textOptions)}
              >
                Try again
              </button>
            </div>
          )}

          <div
            tabIndex={0}
            onClick={focusHiddenInput}
            onFocus={focusHiddenInput}
            role="textbox"
            aria-label="Typing area. Click or focus to type."
            aria-multiline="false"
            className={cn(
              'typing-surface',
              status === 'complete' && 'typing-surface-complete',
            )}
            data-out-of-focus={outOfFocus ? 'true' : 'false'}
          >
            <OutOfFocusWarning visible={outOfFocus} onRefocus={refocus} />

            <TypingDisplay
              comparisons={comparisons}
              currentIndex={currentIndex}
              caretStyle={settings.caretStyle}
              fontSize={settings.fontSize}
              composing={composing}
              smooth={settings.smoothCaret}
              blindMode={settings.blindMode && status === 'typing'}
              indicateTypos={settings.indicateTypos}
              paceCaret={settings.paceCaret && status === 'typing'}
              paceIndex={paceIndex}
              restartEpoch={restartEpoch}
            />

            <textarea
              ref={hiddenInputRef}
              aria-label="Typing input"
              tabIndex={-1}
              defaultValue=""
              onInput={handleTextareaInput}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={(e) => {
                setComposing(false);
                handleInput(e.currentTarget.value);
              }}
              onKeyDown={(e) => {
                // Layout detection must run on keydown: strict mode and
                // stop-on-error silently reject wrong-layout input, so the
                // input value alone can never reveal a Latin keyboard.
                const streak = nextLatinStreak(
                  e.key,
                  e.ctrlKey || e.metaKey || e.altKey,
                  latinStreakRef.current,
                );
                if (streak !== latinStreakRef.current) {
                  latinStreakRef.current = streak;
                  if (streak === 0) {
                    setLayoutMismatch(false);
                  } else {
                    if (streak >= LATIN_STREAK_ALERT_THRESHOLD) setLayoutMismatch(true);
                    // Exact crossing, not >=: once dismissed, the dialog must
                    // not nag again until a Khmer key resets the streak.
                    if (streak === LATIN_STREAK_HELP_THRESHOLD) setShowLayoutHelp(true);
                  }
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  reset();
                  return;
                }
                if (
                  e.key === 'Enter' &&
                  (e.ctrlKey || e.metaKey) &&
                  mode !== 'time' &&
                  status === 'typing'
                ) {
                  e.preventDefault();
                  finishTest();
                }
              }}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              lang="km"
              style={{
                // In-viewport and full-size: iOS Safari refuses to raise the
                // soft keyboard for offscreen/zero-size fields. pointerEvents
                // none keeps taps landing on the surface (whose handler calls
                // focus() synchronously, inside the gesture). 16px font stops
                // iOS from auto-zooming the page on focus.
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                fontSize: 16,
                border: 'none',
                pointerEvents: 'none',
                overflow: 'hidden',
                resize: 'none',
              }}
            />
          </div>

          {settings.showKeyGuide && status !== 'complete' && (
            <KeystrokeHint targetGrapheme={currentTargetGrapheme} typedSoFar={currentTypedPartial} />
          )}

          {settings.showKeyboard && (
            <KhmerKeyboard highlightedKeys={status !== 'complete' ? highlightedKeys : new Set()} />
          )}

          <div className="restart-row">
            {mode !== 'time' && status === 'typing' && (
              <button
                type="button"
                onClick={finishTest}
                className="btn-secondary practice-finish-button"
              >
                Finish
              </button>
            )}
            <button
              type="button"
              onClick={status === 'complete' ? reset : newTest}
              aria-label="Restart test"
              className="restart-button"
              data-state={restartState}
            >
              <LuRefreshCw size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
