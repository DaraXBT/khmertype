'use client';

import { useRef, useEffect } from 'react';
import { LuTrash2, LuX } from 'react-icons/lu';
import { UserSettings, CaretStyle } from '@/types/settings';
import { DEFAULT_SETTINGS } from '@/lib/themes';
import { storage } from '@/lib/storage';
import { cn } from '@/lib/utils';
import ThemeToggle from './ThemeToggle';
import FontSizeControl from './FontSizeControl';
import Toggle from '@/components/ui/Toggle';

interface SettingsPanelProps {
  open: boolean;
  settings: UserSettings;
  onUpdate: (partial: Partial<UserSettings>) => void;
  onClose: () => void;
}

const caretOptions: { value: CaretStyle; label: string }[] = [
  { value: 'line',      label: 'Line'      },
  { value: 'block',     label: 'Block'     },
  { value: 'underline', label: 'Underline' },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="section-label">
      {children}
    </p>
  );
}

function Section({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('settings-section', className)}>
      {children}
    </div>
  );
}

export default function SettingsPanel({
  open,
  settings,
  onUpdate,
  onClose,
}: SettingsPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function handleClose() {
      onClose();
    }

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    // Keyboard-activated controls emit click events with clientX/Y = 0, which
    // the geometry test would misread as a backdrop click and close the panel.
    if (e.detail === 0) return;
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    const { clientX, clientY } = e;
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      dialogRef.current?.close();
    }
  }

  function handleClearAll() {
    const confirmed = window.confirm(
      'Clear all data? This removes your results, personal bests, and settings. This cannot be undone.',
    );
    if (!confirmed) return;
    storage.clearAll();
    onUpdate({ ...DEFAULT_SETTINGS });
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-label="Settings"
      className="settings-dialog"
      style={{
        position: 'fixed',
        inset: 'unset',
        top: 0,
        right: 0,
        bottom: 0,
        margin: 0,
        maxWidth: '24rem',
        width: '100%',
        borderRadius: '8px 0 0 8px',
        borderRight: 'none',
        padding: 0,
      }}
    >
      <div className="settings-panel-root" onClick={(e) => e.stopPropagation()}>
      <div className="settings-panel-header">
        <div>
          <span className="settings-title">Settings</span>
          <span className="settings-subtitle">Typing preferences</span>
        </div>
        <button
          type="button"
          aria-label="Close settings"
          onClick={() => dialogRef.current?.close()}
          className="icon-button"
        >
          <LuX size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="settings-body">

        {/* Theme */}
        <Section>
          <SectionLabel>Theme</SectionLabel>
          <ThemeToggle
            current={settings.theme}
            onChange={(theme) => onUpdate({ theme })}
          />
        </Section>

        {/* Font Size */}
        <Section>
          <SectionLabel>Font Size</SectionLabel>
          <FontSizeControl
            current={settings.fontSize}
            onChange={(fontSize) => onUpdate({ fontSize })}
          />
        </Section>

        {/* Caret Style */}
        <Section>
          <SectionLabel>Caret Style</SectionLabel>
          <div className="segmented-row">
            {caretOptions.map(({ value, label }) => {
              const active = settings.caretStyle === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdate({ caretStyle: value })}
                  className="segment-button"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </Section>

        {/* Display */}
        <Section>
          <SectionLabel>Display</SectionLabel>
          <div className="settings-toggle-list">
            <Toggle
              id="showLiveStats"
              checked={settings.showLiveStats}
              onChange={(v) => onUpdate({ showLiveStats: v })}
              label="Live stats"
            />
            <Toggle
              id="smoothCaret"
              checked={settings.smoothCaret}
              onChange={(v) => onUpdate({ smoothCaret: v })}
              label="Smooth caret"
            />
            <Toggle
              id="strictMode"
              checked={settings.strictMode}
              onChange={(v) => onUpdate({ strictMode: v })}
              label="Strict mode"
            />
            <Toggle
              id="soundEnabled"
              checked={settings.soundEnabled}
              onChange={(v) => onUpdate({ soundEnabled: v })}
              label="Sound"
            />
            <Toggle
              id="showTimerBar"
              checked={settings.showTimerBar}
              onChange={(v) => onUpdate({ showTimerBar: v })}
              label="Timer bar"
            />
          </div>
        </Section>

        {/* Advanced */}
        <Section>
          <SectionLabel>Advanced</SectionLabel>
          <div className="settings-toggle-list">
            <Toggle
              id="blindMode"
              checked={settings.blindMode}
              onChange={(v) => onUpdate({ blindMode: v })}
              label="Blind mode"
            />
            <Toggle
              id="paceCaret"
              checked={settings.paceCaret}
              onChange={(v) => onUpdate({ paceCaret: v })}
              label="Pace caret"
            />
            <Toggle
              id="stopOnError"
              checked={settings.stopOnError === 'letter'}
              onChange={(v) => onUpdate({ stopOnError: v ? 'letter' : 'off' })}
              label="Stop on error"
            />
          </div>
          <div className="segmented-row" style={{ marginTop: '0.65rem' }}>
            {(['off', 'underline'] as const).map((value) => {
              const active = settings.indicateTypos === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdate({ indicateTypos: value })}
                  className="segment-button"
                >
                  {value === 'off' ? 'No typo hints' : 'Underline typos'}
                </button>
              );
            })}
          </div>
        </Section>

        {/* Learning Aids */}
        <Section>
          <SectionLabel>Learning Aids</SectionLabel>
          <div className="settings-toggle-list">
            <Toggle
              id="showKeyGuide"
              checked={settings.showKeyGuide}
              onChange={(v) => onUpdate({ showKeyGuide: v })}
              label="Key guide"
            />
            <Toggle
              id="showKeyboard"
              checked={settings.showKeyboard}
              onChange={(v) => onUpdate({ showKeyboard: v })}
              label="On-screen keyboard"
            />
          </div>
        </Section>

        {/* Data */}
        <Section className="settings-section-last">
          <SectionLabel>Data</SectionLabel>
          <button
            type="button"
            onClick={handleClearAll}
            className="clear-button btn-with-icon"
          >
            <LuTrash2 size={16} strokeWidth={1.8} aria-hidden="true" />
            Clear all data
          </button>
        </Section>

      </div>
      </div>
    </dialog>
  );
}
