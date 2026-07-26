'use client';

import { useEffect, useRef } from 'react';
import { LuKeyboard, LuX } from 'react-icons/lu';
import { isKhmerKey } from '@/lib/typing-engine';

interface LayoutHelpDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Full instructions for users stuck on a non-Khmer keyboard layout. The
 * inline banner handles quick slips; this dialog opens only after a sustained
 * Latin streak — a signal the user cannot switch (or has no Khmer layout
 * installed) and needs to be told how.
 */
export default function LayoutHelpDialog({ open, onClose }: LayoutHelpDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // The dialog holds focus while open, so the typing area cannot observe the
  // layout switch. Watch here and close the moment a Khmer key arrives.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isKhmerKey(event.key)) dialog.close();
    };
    dialog.addEventListener('keydown', handleKeyDown);
    return () => dialog.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.detail === 0) return;
    const rect = dialogRef.current?.getBoundingClientRect();
    if (!rect) return;
    const outside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (outside) dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      aria-label="Khmer keyboard help"
      style={{ width: '100%', maxWidth: '30rem' }}
    >
      <div onClick={(e) => e.stopPropagation()} className="dialog-content">
        <div className="dialog-header">
          <div>
            <h2 className="dialog-title">
              <LuKeyboard size={18} strokeWidth={1.8} aria-hidden="true" style={{ verticalAlign: '-3px', marginRight: '0.4rem' }} />
              ត្រូវការក្ដារចុចខ្មែរ
            </h2>
            <p className="dialog-subtitle">
              Your keyboard is typing Latin letters — KhmerType needs a Khmer (NiDA) layout.
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close keyboard help"
            className="icon-button"
          >
            <LuX size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <section className="layout-help-section">
          <h3 className="layout-help-heading">ប្ដូរក្ដារចុច · Switch keyboard</h3>
          <ul className="layout-help-list">
            <li>
              <span className="layout-help-os">macOS</span>
              <span><kbd>⌃ control</kbd> + <kbd>space</kbd> (or the <kbd>🌐</kbd> key)</span>
            </li>
            <li>
              <span className="layout-help-os">Windows</span>
              <span><kbd>⊞ Win</kbd> + <kbd>space</kbd></span>
            </li>
            <li>
              <span className="layout-help-os">Phone</span>
              <span>Tap the <kbd>🌐</kbd> globe key on your keyboard</span>
            </li>
          </ul>
        </section>

        <section className="layout-help-section">
          <h3 className="layout-help-heading">មិនទាន់មានក្ដារចុចខ្មែរ? · No Khmer keyboard yet?</h3>
          <ul className="layout-help-list">
            <li>
              <span className="layout-help-os">macOS</span>
              <span>System Settings → Keyboard → Input Sources → add “Khmer”</span>
            </li>
            <li>
              <span className="layout-help-os">Windows</span>
              <span>Settings → Time &amp; Language → Language → add “Khmer”</span>
            </li>
            <li>
              <span className="layout-help-os">Phone</span>
              <span>Keyboard settings → Languages → add Khmer</span>
            </li>
          </ul>
        </section>

        <div className="result-actions" style={{ display: 'flex' }}>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn-primary"
          >
            ខ្ញុំបានប្ដូរហើយ — Try again
          </button>
        </div>
      </div>
    </dialog>
  );
}
