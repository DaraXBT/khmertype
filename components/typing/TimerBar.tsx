'use client';

interface TimerBarProps {
  progress: number;
  visible: boolean;
}

export default function TimerBar({ progress, visible }: TimerBarProps) {
  if (!visible) return null;

  const pct = Math.min(100, Math.max(0, progress * 100));

  return (
    <div
      className="timer-bar"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Time remaining"
    >
      <div className="timer-bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}