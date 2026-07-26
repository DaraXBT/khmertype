'use client';

import { CaretStyle } from '@/types/settings';

interface CaretProps {
  style: CaretStyle;
  smooth?: boolean;
  hidden?: boolean;
  variant?: 'default' | 'pace';
}

export function Caret({ style, smooth = true, hidden = false, variant = 'default' }: CaretProps) {
  if (hidden) return null;

  const blinkClass = variant === 'pace' ? '' : (smooth ? 'caret-smooth-blink' : 'caret-blink');
  const color = variant === 'pace' ? 'var(--caret-pace)' : 'var(--caret)';

  if (style === 'line') {
    return (
      <span
        aria-hidden="true"
        className={blinkClass}
        style={{
          display: 'inline-block',
          width: '0.08em',
          minWidth: '2px',
          height: '1.35em',
          background: color,
          verticalAlign: '-0.22em',
          marginRight: '0.02em',
          borderRadius: '999px',
        }}
      />
    );
  }

  if (style === 'block') {
    return (
      <span
        aria-hidden="true"
        className={blinkClass}
        style={{
          display: 'inline-block',
          width: '0.68em',
          height: '1.18em',
          background: color,
          opacity: variant === 'pace' ? 0.5 : 0.26,
          verticalAlign: '-0.18em',
          marginLeft: '-0.68em',
          borderRadius: '4px',
          pointerEvents: 'none',
        }}
      />
    );
  }

  if (style === 'underline') {
    return (
      <span
        aria-hidden="true"
        className={blinkClass}
        style={{
          display: 'inline-block',
          width: '0.68em',
          height: '0.08em',
          minHeight: '2px',
          background: color,
          verticalAlign: '-0.12em',
          borderRadius: '999px',
        }}
      />
    );
  }

  return null;
}
