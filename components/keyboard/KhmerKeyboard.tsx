'use client';

import { useEffect, useRef } from 'react';
import { KEYBOARD_ROWS, KEY_CHARS } from '@/lib/khmer-keymap';
import KeyboardKey from './KeyboardKey';

interface KhmerKeyboardProps {
  // Format: 'none+q', 'shift+k', 'altgr+e'
  highlightedKeys: Set<string>;
}

// Keys that should render wider in the visual layout
const WIDE_KEYS = new Set(['\\', "'", ';']);

// Physical-key codes → our keymap names. event.code reflects the physical
// key regardless of the active OS layout, which is exactly what an on-screen
// keyboard mirror wants.
const PUNCT_CODES: Record<string, string> = {
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Space: 'space',
};

function codeToKeyName(code: string): string | null {
  if (code.startsWith('Key') && code.length === 4) return code[3].toLowerCase();
  if (code.startsWith('Digit') && code.length === 6) return code[5];
  return PUNCT_CODES[code] ?? null;
}

function isHighlighted(key: string, highlightedKeys: Set<string>): boolean {
  return (
    highlightedKeys.has(`none+${key}`) ||
    highlightedKeys.has(`shift+${key}`) ||
    highlightedKeys.has(`altgr+${key}`)
  );
}

export default function KhmerKeyboard({ highlightedKeys }: KhmerKeyboardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const flashTimersRef = useRef<Map<string, number>>(new Map());
  const lastPressedRef = useRef<string | null>(null);

  // Flash keys on real key presses, imperatively — re-rendering the whole
  // keyboard per keystroke would be wasteful for a purely visual pulse.
  useEffect(() => {
    const timers = flashTimersRef.current;

    const keyEl = (keyName: string) =>
      rootRef.current?.querySelector(`[data-key="${CSS.escape(keyName)}"]`);

    const setPressed = (keyName: string, pressed: boolean) => {
      keyEl(keyName)?.classList.toggle('keyboard-key-pressed', pressed);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const keyName = codeToKeyName(event.code);
      if (!keyName) return;
      lastPressedRef.current = keyName;
      setPressed(keyName, true);
      const existing = timers.get(keyName);
      if (existing !== undefined) window.clearTimeout(existing);
      // Keyup can be lost to a focus change; never leave a key stuck lit.
      timers.set(keyName, window.setTimeout(() => setPressed(keyName, false), 350));
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const keyName = codeToKeyName(event.code);
      if (!keyName) return;
      const existing = timers.get(keyName);
      if (existing !== undefined) {
        window.clearTimeout(existing);
        timers.delete(keyName);
      }
      setPressed(keyName, false);
    };

    // The typing engine announces a cluster going wrong (including inputs
    // rejected by strict mode, which never turn any grapheme red); the key
    // that caused it pulses in the error color.
    const handleClusterError = () => {
      const keyName = lastPressedRef.current;
      if (!keyName) return;
      const el = keyEl(keyName);
      if (!el) return;
      el.classList.remove('keyboard-key-error');
      void (el as HTMLElement).offsetWidth;
      el.classList.add('keyboard-key-error');
      window.setTimeout(() => el.classList.remove('keyboard-key-error'), 300);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('khmertype:cluster-error', handleClusterError);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('khmertype:cluster-error', handleClusterError);
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return (
    <div ref={rootRef} className="khmer-keyboard" aria-label="NiDA Khmer keyboard layout">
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
          baseChar="ZWSP"
          shiftChar="␣ space"
          highlighted={isHighlighted('space', highlightedKeys)}
          wide
        />
      </div>
      {/* The single most confusing NiDA behavior deserves an explicit legend:
          plain Space types an invisible zero-width separator, not a space. */}
      <p className="keyboard-space-note">
        Space → ចន្លោះមើលមិនឃើញ (invisible ZWSP) · Shift + Space → ដកឃ្លាធម្មតា (real space ␣)
      </p>
    </div>
  );
}
