'use client';

import { useState, useEffect, useRef, useCallback, type MutableRefObject } from 'react';
import type { TestMode, TimeOption, TestStatus, GraphemeComparison } from '@/types/typing';
import {
  nextGpmSample,
  INITIAL_GPM_SAMPLE_STATE,
  MAX_GPM_SAMPLES,
  type GpmSampleState,
} from '@/lib/typing-metrics';

interface UseTypingTimerOptions {
  status: TestStatus;
  startTime: number | null;
  mode: TestMode;
  timeOption: TimeOption;
  comparisonsRef: MutableRefObject<GraphemeComparison[]>;
  onTimeUp: () => void;
}

export function useTypingTimer({
  status,
  startTime,
  mode,
  timeOption,
  comparisonsRef,
  onTimeUp,
}: UseTypingTimerOptions) {
  const [timerMs, setTimerMs] = useState(0);
  const [gpmSamples, setGpmSamples] = useState<number[]>([]);
  const sampleStateRef = useRef<GpmSampleState>({ ...INITIAL_GPM_SAMPLE_STATE });
  const timeUpFiredRef = useRef(false);

  const resetTimer = useCallback(() => {
    setTimerMs(0);
    setGpmSamples([]);
    sampleStateRef.current = { ...INITIAL_GPM_SAMPLE_STATE };
    timeUpFiredRef.current = false;
  }, []);

  useEffect(() => {
    if (status !== 'typing' || startTime === null) return;
    timeUpFiredRef.current = false;

    const intervalId = setInterval(() => {
      const elapsed = performance.now() - startTime;
      setTimerMs(elapsed);

      const currentCorrect = comparisonsRef.current.filter((c) => c.status === 'correct').length;
      const sample = nextGpmSample(elapsed, currentCorrect, sampleStateRef.current);
      if (sample.sampled) {
        sampleStateRef.current = sample.state;
        setGpmSamples((prev) => [...prev, sample.windowGpm].slice(-MAX_GPM_SAMPLES));
      }

      if (mode === 'time' && elapsed >= timeOption * 1000 && !timeUpFiredRef.current) {
        timeUpFiredRef.current = true;
        clearInterval(intervalId);
        onTimeUp();
      }
    }, 100);

    return () => clearInterval(intervalId);
  }, [status, startTime, mode, timeOption, comparisonsRef, onTimeUp]);

  return { timerMs, gpmSamples, resetTimer };
}