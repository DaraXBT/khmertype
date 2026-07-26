'use client';

import type { GraphemeReplayEntry } from '@/types/results';
import { cn } from '@/lib/utils';

interface ResultReplayProps {
  replay: GraphemeReplayEntry[];
  rawInput?: string;
}

export default function ResultReplay({ replay, rawInput }: ResultReplayProps) {
  if (replay.length === 0 && !rawInput) return null;

  return (
    <div className="result-replay" aria-label="Grapheme replay">
      {replay.length > 0 && (
        <div className="result-replay-comparison">
          {replay.map((entry, i) => (
            <span
              key={`${entry.target}-${i}`}
              className={cn(
                entry.status === 'correct' && 'grapheme-correct',
                entry.status === 'incorrect' && 'grapheme-incorrect',
                entry.status === 'extra' && 'grapheme-extra',
                (entry.status === 'pending' || entry.status === 'typing') && 'grapheme-pending',
              )}
              data-status={entry.status}
            >
              {entry.status === 'incorrect' || entry.status === 'extra'
                ? (entry.typed || entry.target)
                : (entry.target || entry.typed || '')}
            </span>
          ))}
        </div>
      )}
      {rawInput && (
        <div className="result-raw-input">
          <span className="result-raw-label">Typed input</span>
          <p lang="km">{rawInput}</p>
        </div>
      )}
    </div>
  );
}
