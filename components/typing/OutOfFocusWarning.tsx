'use client';

import { LuMousePointerClick } from 'react-icons/lu';

interface OutOfFocusWarningProps {
  visible: boolean;
  onRefocus: () => void;
}

export default function OutOfFocusWarning({ visible, onRefocus }: OutOfFocusWarningProps) {
  if (!visible) return null;

  return (
    <button
      type="button"
      className="out-of-focus-warning"
      onClick={onRefocus}
      aria-label="Click to resume typing"
    >
      <LuMousePointerClick size={20} strokeWidth={1.7} aria-hidden="true" />
      <span>Click here or press any key to focus</span>
    </button>
  );
}