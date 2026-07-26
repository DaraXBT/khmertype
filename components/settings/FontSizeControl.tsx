'use client';

import { FontSize } from '@/types/settings';

interface FontSizeControlProps {
  current: FontSize;
  onChange: (s: FontSize) => void;
}

const sizes: { value: FontSize; rem: string; label: string }[] = [
  { value: 'sm', rem: '0.75rem',  label: 'Small'        },
  { value: 'md', rem: '1rem',     label: 'Medium'       },
  { value: 'lg', rem: '1.375rem', label: 'Large'        },
  { value: 'xl', rem: '1.75rem',  label: 'Extra Large'  },
];

export default function FontSizeControl({ current, onChange }: FontSizeControlProps) {
  return (
    <div className="segmented-row">
      {sizes.map(({ value, rem, label }) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            aria-label={label}
            onClick={() => onChange(value)}
            className="segment-button"
            style={{ fontSize: rem }}
          >
            A
          </button>
        );
      })}
    </div>
  );
}
