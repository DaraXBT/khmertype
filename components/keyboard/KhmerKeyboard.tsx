'use client';

import { KEYBOARD_ROWS, KEY_CHARS, KeyModifier } from '@/lib/khmer-keymap';
import KeyboardKey from './KeyboardKey';

interface KhmerKeyboardProps {
  // Format: 'none+q', 'shift+k', 'altgr+e'
  highlightedKeys: Set<string>;
}

// Keys that should render wider in the visual layout
const WIDE_KEYS = new Set(['\\', "'", ';']);

function isHighlighted(key: string, highlightedKeys: Set<string>): boolean {
  return (
    highlightedKeys.has(`none+${key}`) ||
    highlightedKeys.has(`shift+${key}`) ||
    highlightedKeys.has(`altgr+${key}`)
  );
}

export default function KhmerKeyboard({ highlightedKeys }: KhmerKeyboardProps) {
  return (
    <div className="khmer-keyboard" aria-label="NiDA Khmer keyboard layout">
      {KEYBOARD_ROWS.map((row, rowIdx) => (
        <div key={rowIdx} className="keyboard-row">
          {row.map((key) => {
            const chars = KEY_CHARS[key];
            return (
              <KeyboardKey
                key={key}
                keyName={key}
                baseChar={chars?.base}
                shiftChar={chars?.shift}
                highlighted={isHighlighted(key, highlightedKeys)}
                wide={WIDE_KEYS.has(key)}
              />
            );
          })}
        </div>
      ))}
      <div className="keyboard-row keyboard-space-row">
        <KeyboardKey
          keyName="space"
          baseChar="Space"
          highlighted={isHighlighted('space', highlightedKeys)}
          wide
        />
      </div>
    </div>
  );
}
