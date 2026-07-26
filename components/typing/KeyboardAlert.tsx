'use client';

import { LuKeyboard, LuX } from 'react-icons/lu';

interface KeyboardAlertProps {
  onDismiss: () => void;
}

export default function KeyboardAlert({ onDismiss }: KeyboardAlertProps) {
  return (
    <div
      className="keyboard-alert"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <LuKeyboard size={16} strokeWidth={1.8} className="keyboard-alert-icon" aria-hidden="true" />
      <div className="keyboard-alert-text">
        <span className="keyboard-alert-km">ប្ដូរក្ដារចុចទៅជាអក្សរខ្មែរ (NiDA)</span>
        <span className="keyboard-alert-en">Switch your keyboard to Khmer (NiDA)</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss keyboard alert"
        className="keyboard-alert-dismiss"
      >
        <LuX size={14} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
