'use client';

import { TypingStats, TestStatus } from '@/types/typing';
import { cn } from '@/lib/utils';

interface StatsBarProps {
  stats: TypingStats;
  status: TestStatus;
  timerDisplay: string;
  showLiveStats: boolean;
}

export default function StatsBar({ stats, status, timerDisplay, showLiveStats }: StatsBarProps) {
  const visible = showLiveStats && status !== 'idle';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        'stats-bar',
        !visible && 'stats-bar-hidden',
      )}
    >
      <span className="stat-timer">
        {timerDisplay}
      </span>
      {status === 'typing' && (
        <>
          <span className="stat-live">
            {Math.round(stats.gpm)} gpm
          </span>
          <span className="stat-live">
            {stats.accuracy}%
          </span>
        </>
      )}
    </div>
  );
}