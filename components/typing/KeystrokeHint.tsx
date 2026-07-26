'use client';

import { useMemo } from 'react';
import { getRemainingKeyPresses } from '@/lib/khmer-keymap';

interface KeystrokeHintProps {
  targetGrapheme: string;
  typedSoFar?: string;
}

export default function KeystrokeHint({ targetGrapheme, typedSoFar = '' }: KeystrokeHintProps) {
  const keys = useMemo(
    () => getRemainingKeyPresses(targetGrapheme, typedSoFar),
    [targetGrapheme, typedSoFar],
  );

  if (keys.length === 0) return null;

  return (
    <div className="keystroke-hint" aria-label="Keys to press for current character">
      <span className="keystroke-hint-label">Type:</span>
      <div className="keystroke-keys">
        {keys.map((kp, i) => (
          <span key={`${kp.label}-${i}`} className="key-badge">
            {kp.modifier === 'shift' && (
              <span className="key-badge-mod">Shift</span>
            )}
            {kp.modifier === 'altgr' && (
              <span className="key-badge-mod">AltGr</span>
            )}
            <span className="key-badge-main">{kp.key === 'space' ? 'Space' : kp.key.toUpperCase()}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
