'use client';

import { useRef, useState, useEffect, useMemo } from 'react';
import { LuTrash2, LuX } from 'react-icons/lu';
import { storage } from '@/lib/storage';
import {
  CURRENT_METRICS_VERSION,
  LEGACY_METRICS_VERSION,
} from '@/lib/metrics-version';
import type { SavedResult } from '@/types/results';
import type { TestMode } from '@/types/typing';

interface HistoryListProps {
  open: boolean;
  onClose: () => void;
}

const MODE_LABELS: Record<TestMode, string> = {
  time: 'Timed',
  length: 'Graphemes',
  practice: 'Practice',
  custom: 'Custom',
};

function formatDelta(value: number, suffix: string): string {
  const rounded = Math.round(value);
  if (rounded === 0) return `±0${suffix}`;
  return rounded > 0 ? `+${rounded}${suffix}` : `${rounded}${suffix}`;
}

function resultKey(result: SavedResult): string {
  return `${result.metricsVersion}:${result.mode}`;
}

function ResultRow({
  result,
  personalBest,
}: {
  result: SavedResult;
  personalBest?: SavedResult;
}) {
  const gpmDelta = personalBest ? result.stats.gpm - personalBest.stats.gpm : null;
  const accDelta = personalBest ? result.stats.accuracy - personalBest.stats.accuracy : null;

  return (
    <li className="history-row">
      <div className="history-gpm">{Math.round(result.stats.gpm)}</div>
      <div className="history-main">
        <div className="history-meta">
          <span>{Math.round(result.stats.accuracy)}% accuracy</span>
          <span className="history-mode">{MODE_LABELS[result.mode]}</span>
          {result.metricsVersion === LEGACY_METRICS_VERSION && (
            <span className="history-version-badge">Legacy scoring</span>
          )}
          {gpmDelta !== null && (
            <span className={gpmDelta >= 0 ? 'history-delta-positive' : 'history-delta-negative'}>
              {formatDelta(gpmDelta, ' gpm')}
            </span>
          )}
          {accDelta !== null && (
            <span className={accDelta >= 0 ? 'history-delta-positive' : 'history-delta-negative'}>
              {formatDelta(accDelta, '%')}
            </span>
          )}
        </div>
        {result.textSnippet && <div className="history-snippet">{result.textSnippet}</div>}
      </div>
      <time className="history-date">
        {new Date(result.timestamp).toLocaleDateString()}
      </time>
    </li>
  );
}

function BestSection({
  label,
  results,
  legacy = false,
}: {
  label: string;
  results: SavedResult[];
  legacy?: boolean;
}) {
  if (results.length === 0) return null;
  return (
    <section className="history-best-section">
      <div className="history-best-label">{label}</div>
      <div className="history-best-grid">
        {results.map((result) => (
          <div key={resultKey(result)} className="history-best-card">
            <div className="history-best-score">{Math.round(result.stats.gpm)}</div>
            <div className="history-best-mode">{MODE_LABELS[result.mode]}</div>
            {legacy && <div className="history-version-badge">Legacy scoring</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HistoryList({ open, onClose }: HistoryListProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [results, setResults] = useState<SavedResult[]>([]);
  const [personalBests, setPersonalBests] = useState<SavedResult[]>([]);
  const [mistakesOnly, setMistakesOnly] = useState(false);

  const pbByVersionAndMode = useMemo(() => {
    const map = new Map<string, SavedResult>();
    for (const personalBest of personalBests) {
      map.set(resultKey(personalBest), personalBest);
    }
    return map;
  }, [personalBests]);

  const currentBests = useMemo(
    () => personalBests.filter((result) => result.metricsVersion === CURRENT_METRICS_VERSION),
    [personalBests],
  );
  const legacyBests = useMemo(
    () => personalBests.filter((result) => result.metricsVersion === LEGACY_METRICS_VERSION),
    [personalBests],
  );
  const visibleResults = useMemo(
    () => (mistakesOnly ? results.filter((result) => result.stats.mistakes > 0) : results),
    [results, mistakesOnly],
  );

  useEffect(() => {
    if (!open) return;
    setResults(storage.getResults().slice(0, 12));
    const stored = storage.getPersonalBest();
    const flattened = [
      ...Object.values(stored[CURRENT_METRICS_VERSION] ?? {}),
      ...Object.values(stored[LEGACY_METRICS_VERSION] ?? {}),
    ]
      .filter((result): result is SavedResult => Boolean(result))
      .sort((a, b) => b.stats.gpm - a.stats.gpm);
    setPersonalBests(flattened);
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;
    if (clickedOutside) dialogRef.current?.close();
  }

  function handleClearHistory() {
    if (!window.confirm('Clear all test history and personal bests?')) return;
    storage.clearResults();
    setResults([]);
    setPersonalBests([]);
  }

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      style={{ width: '100%', maxWidth: '34rem' }}
      aria-label="Typing history"
    >
      <div onClick={(event) => event.stopPropagation()} className="history-shell">
        <div className="dialog-header history-header">
          <div>
            <h2 className="dialog-title">History</h2>
            <p className="dialog-subtitle">Recent local results</p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close history"
            className="icon-button"
          >
            <LuX size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="history-content">
          <BestSection label="Best · v2" results={currentBests} />
          <BestSection label="Legacy best" results={legacyBests} legacy />
          {legacyBests.length > 0 && currentBests.length > 0 && (
            <p className="history-version-note">Legacy and v2 scores are not directly comparable.</p>
          )}

          {results.length > 0 && (
            <div className="history-filter-row">
              <button
                type="button"
                className="segment-button"
                aria-pressed={mistakesOnly}
                onClick={() => setMistakesOnly((value) => !value)}
              >
                {mistakesOnly ? 'Showing mistakes' : 'Mistakes only'}
              </button>
            </div>
          )}

          {visibleResults.length === 0 ? (
            <p className="empty-state">
              {mistakesOnly
                ? 'No tests with mistakes in recent history.'
                : 'No results yet. Complete a test to see your history.'}
            </p>
          ) : (
            <ul className="history-list">
              {visibleResults.map((result) => (
                <ResultRow
                  key={result.id}
                  result={result}
                  personalBest={pbByVersionAndMode.get(resultKey(result))}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="history-footer">
          <button
            type="button"
            onClick={handleClearHistory}
            className="clear-button btn-with-icon"
          >
            <LuTrash2 size={16} strokeWidth={1.8} aria-hidden="true" />
            Clear history
          </button>
        </div>
      </div>
    </dialog>
  );
}
