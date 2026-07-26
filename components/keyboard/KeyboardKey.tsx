'use client';

interface KeyboardKeyProps {
  keyName: string;
  baseChar?: string;
  shiftChar?: string;
  highlighted?: boolean;
  wide?: boolean;
}

// J key (COENG, U+17D2) is invisible on its own; render a placeholder
function renderChar(char: string | undefined, isCoeng?: boolean): React.ReactNode {
  if (!char) return null;
  if (isCoeng) return <span className="key-coeng-badge">‌្</span>;
  return char;
}

export default function KeyboardKey({
  keyName,
  baseChar,
  shiftChar,
  highlighted = false,
  wide = false,
}: KeyboardKeyProps) {
  const isCoengKey = keyName === 'j';

  return (
    <span
      className={[
        'keyboard-key',
        highlighted ? 'keyboard-key-highlighted' : '',
        wide ? 'keyboard-key-wide' : '',
      ].filter(Boolean).join(' ')}
      data-key={keyName}
      aria-label={`Key ${keyName.toUpperCase()}${baseChar ? ': ' + baseChar : ''}`}
    >
      {shiftChar && (
        <span className="key-shift-char">{shiftChar}</span>
      )}
      <span className="key-base-char">
        {isCoengKey ? renderChar(baseChar, true) : (baseChar ?? keyName)}
      </span>
    </span>
  );
}
