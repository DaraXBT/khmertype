'use client';

import { ChangeEvent, useId } from 'react';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  id?: string;
  className?: string;
}

export default function Toggle({
  checked,
  onChange,
  label,
  id,
  className,
}: ToggleProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    onChange(e.target.checked);
  }

  return (
    <label
      htmlFor={inputId}
      className={className ? `toggle-row ${className}` : 'toggle-row'}
    >
      <input
        type="checkbox"
        id={inputId}
        checked={checked}
        onChange={handleChange}
        className="toggle-input"
      />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
      {label && (
        <span className="toggle-label">{label}</span>
      )}
    </label>
  );
}
