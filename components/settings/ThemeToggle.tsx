'use client';

import { ThemeName } from '@/types/settings';

interface ThemeToggleProps {
  current: ThemeName;
  onChange: (t: ThemeName) => void;
}

const themes: { value: ThemeName; label: string; dot: string }[] = [
  { value: 'khmer-night', label: 'Night',  dot: '#1a1a1a' },
  { value: 'lotus-light', label: 'Light',  dot: '#f5f0eb' },
  { value: 'angkor-stone', label: 'Stone', dot: '#2a2318' },
  { value: 'mekong-blue', label: 'Mekong', dot: '#0a0f1a' },
];

export default function ThemeToggle({ current, onChange }: ThemeToggleProps) {
  return (
    <div className="segmented-row">
      {themes.map(({ value, label, dot }) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            className="segment-button"
          >
            <span
              className="theme-dot"
              style={{ backgroundColor: dot }}
            />
            {label}
          </button>
        );
      })}
    </div>
  );
}
