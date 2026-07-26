'use client';

import { useRef, useEffect, useState } from 'react';
import { LuClipboardCopy, LuChevronDown, LuChevronUp, LuX } from 'react-icons/lu';
import type { TypingStats, TestMode } from '@/types/typing';
import type { GraphemeReplayEntry } from '@/types/results';
import ResultCard from './ResultCard';
import ResultReplay from './ResultReplay';
import GpmChart from './GpmChart';

interface ResultModalProps {
  open: boolean;
  stats: TypingStats | null;
  mode: TestMode;
  replay?: GraphemeReplayEntry[];
  rawInput?: string;
  gpmSamples?: number[];
  isPersonalBest?: boolean;
  /** The personal best before this result, for the PB reference line. */
  previousBestGpm?: number;
  onRetry: () => void;
  onNewTest: () => void;
  onClose: () => void;
}

export default function ResultModal({
  open,
  stats,
  mode,
  replay,
  rawInput,
  gpmSamples,
  isPersonalBest,
  previousBestGpm,
  onRetry,
  onNewTest,
  onClose,
}: ResultModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showDetails, setShowDetails] = useState(false);
  const programmaticCloseRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && stats !== null) {
      if (!dialog.open) dialog.showModal();
      setShowDetails(false);
    } else if (dialog.open) {
      programmaticCloseRef.current = true;
      dialog.close();
    }
  }, [open, stats]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      // The native 'close' event is asynchronous. When the close was driven
      // by `open` turning false (Retry/New test), a stale event arriving
      // after a rapid re-completion must not clobber the freshly opened
      // result. Only user-initiated closes (Esc, backdrop, ✕) propagate.
      if (programmaticCloseRef.current) {
        programmaticCloseRef.current = false;
        return;
      }
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  if (stats === null) return null;
  const resultStats = stats;
  const hasDetails = Boolean(rawInput) || (replay && replay.length > 0) || (gpmSamples && gpmSamples.length >= 2);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clickedOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clickedOutside) dialogRef.current?.close();
  }

  function handleShare() {
    const text = `KhmerType result: ${Math.round(resultStats.gpm)} GPM | ${Math.round(resultStats.accuracy)}% accuracy | Mode: ${mode}`;
    // navigator.clipboard is undefined on insecure origins; a bare property
    // access would throw synchronously before .catch could attach.
    navigator.clipboard?.writeText(text).catch(() => {
      // Clipboard may be unavailable in restricted contexts.
    });
  }

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      style={{ width: '100%', maxWidth: '31rem' }}
      aria-label="Typing results"
    >
      <div onClick={(e) => e.stopPropagation()} className="dialog-content">
        <div className="dialog-header">
          <div>
            <h2 className="dialog-title">
              Results
            </h2>
            <p className="dialog-subtitle">
              Khmer grapheme typing summary
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close results"
            className="icon-button"
          >
            <LuX size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <ResultCard
          key={`${resultStats.duration}-${resultStats.totalGraphemes}-${resultStats.gpm}-${resultStats.accuracy}`}
          stats={resultStats}
          mode={mode}
          isPersonalBest={isPersonalBest}
        />

        {gpmSamples && gpmSamples.length >= 2 && (
          <GpmChart
            samples={gpmSamples}
            peakGpm={Math.max(...gpmSamples)}
            consistency={resultStats.consistency}
            previousBestGpm={previousBestGpm}
          />
        )}

        {hasDetails && (
          <div className="result-details-section">
            <button
              type="button"
              className="result-details-toggle btn-with-icon"
              onClick={() => setShowDetails((v) => !v)}
              aria-expanded={showDetails}
            >
              {showDetails ? (
                <LuChevronUp size={16} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <LuChevronDown size={16} strokeWidth={1.8} aria-hidden="true" />
              )}
              {showDetails ? 'Hide details' : 'Show details'}
            </button>
            {showDetails && ((replay && replay.length > 0) || rawInput) && (
              <ResultReplay replay={replay ?? []} rawInput={rawInput} />
            )}
          </div>
        )}

        <div className="result-actions">
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={onNewTest}
            className="btn-secondary"
          >
            New test
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="btn-ghost btn-with-icon"
          >
            <LuClipboardCopy size={16} strokeWidth={1.8} aria-hidden="true" />
            Share
          </button>
        </div>
      </div>
    </dialog>
  );
}
