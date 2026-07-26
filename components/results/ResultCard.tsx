import { LuTrophy } from 'react-icons/lu';
import type { TypingStats, TestMode } from '@/types/typing';
import { formatTime } from '@/lib/utils';

interface ResultCardProps {
  stats: TypingStats;
  mode: TestMode;
  isPersonalBest?: boolean;
  compact?: boolean;
}

const MODE_LABELS: Record<TestMode, string> = {
  time: 'Timed',
  length: 'Graphemes',
  practice: 'Practice',
  custom: 'Custom',
};

function StatTile({
  value,
  label,
  tone,
}: {
  value: string | number;
  label: string;
  tone?: 'correct' | 'incorrect' | 'muted';
}) {
  const color =
    tone === 'correct'
      ? 'var(--text-correct)'
      : tone === 'incorrect'
        ? 'var(--text-incorrect)'
        : 'var(--text-primary)';

  return (
    <div className="stat-tile">
      <div className="stat-value" data-tone={tone} style={{ color }}>
        {value}
      </div>
      <div className="stat-label">
        {label}
      </div>
    </div>
  );
}

export default function ResultCard({ stats, mode, isPersonalBest, compact }: ResultCardProps) {
  return (
    <section className="result-card" aria-label="Typing result summary">
      <div className="result-card-top">
        <span className="result-mode">
          {MODE_LABELS[mode]}
        </span>
        {isPersonalBest && (
          <span className="result-badge">
            <LuTrophy size={12} strokeWidth={2} aria-hidden="true" />
            Personal best
          </span>
        )}
      </div>

      <div className="result-primary-grid">
        <div>
          <div className="result-primary-value" data-compact={compact ? 'true' : undefined}>
            {Math.round(stats.gpm)}
          </div>
          <div className="result-primary-label">
            graphemes / min
          </div>
        </div>

        <div>
          <div className="result-primary-value" data-compact={compact ? 'true' : undefined}>
            {Math.round(stats.accuracy)}%
          </div>
          <div className="result-primary-label">
            accuracy
          </div>
        </div>
      </div>

      {!compact && (
        <div className="result-secondary-grid">
          <StatTile value={`${Math.round(stats.consistency)}%`} label="consistency" />
          <StatTile value={formatTime(stats.duration)} label="duration" />
          <StatTile value={stats.totalGraphemes} label="total" />
          <StatTile value={stats.correctGraphemes} label="correct" tone="correct" />
          <StatTile value={stats.incorrectGraphemes} label="incorrect" tone="incorrect" />
          <StatTile value={stats.extraGraphemes} label="extra" tone="incorrect" />
        </div>
      )}
    </section>
  );
}
