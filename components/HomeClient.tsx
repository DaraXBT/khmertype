'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { LuHistory, LuSettings } from 'react-icons/lu';
import { useSettings } from '@/hooks/useSettings';
import TypingTest, { type TypingTestControls } from '@/components/typing/TypingTest';
import ErrorBoundary from '@/components/ErrorBoundary';
import { storage } from '@/lib/storage';
import { generateId } from '@/lib/utils';
import type { TestMode } from '@/types/typing';
import type { SavedResult, TestCompletionData } from '@/types/results';

const ResultModal = dynamic(() => import('@/components/results/ResultModal'), { ssr: false });
const HistoryList = dynamic(() => import('@/components/results/HistoryList'), { ssr: false });
const SettingsPanel = dynamic(() => import('@/components/settings/SettingsPanel'), { ssr: false });
const CommandMenu = dynamic(() => import('@/components/ui/CommandMenu'), { ssr: false });

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export default function HomeClient() {
  const { settings, updateSettings, mounted } = useSettings();
  const focusTypingRef = useRef<(() => void) | null>(null);
  const testControlsRef = useRef<TypingTestControls | null>(null);

  const [showResult, setShowResult] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showCommand, setShowCommand] = useState(false);
  const [lastResult, setLastResult] = useState<TestCompletionData | null>(null);
  const [isPersonalBest, setIsPersonalBest] = useState(false);

  const returnFocus = useCallback(() => {
    window.setTimeout(() => focusTypingRef.current?.(), 0);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommand((prev) => !prev);
        return;
      }

      if (isTypingTarget(e.target)) return;
      if (showCommand || showSettings || showHistory || showResult) return;

      const key = e.key.toLowerCase();
      if (key === 'h') {
        e.preventDefault();
        setShowHistory(true);
      } else if (key === 's') {
        e.preventDefault();
        setShowSettings(true);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCommand, showSettings, showHistory, showResult]);

  const handleResult = useCallback((data: TestCompletionData) => {
    const personalBests = storage.getPersonalBest();
    const currentBest = personalBests[data.metricsVersion]?.[data.mode];
    const isPB = !currentBest || data.stats.gpm > currentBest.stats.gpm;

    const result: SavedResult = {
      id: generateId(),
      timestamp: new Date().getTime(),
      metricsVersion: data.metricsVersion,
      stats: data.stats,
      mode: data.mode,
      textSnippet: data.text.slice(0, 54),
      rawInput: data.rawInput,
      replay: data.replay,
      gpmSamples: data.gpmSamples,
    };

    storage.addResult(result);
    if (isPB) storage.updatePersonalBest(result);

    setLastResult(data);
    setIsPersonalBest(isPB);
    setShowResult(true);
  }, []);

  const resetTest = useCallback(() => {
    testControlsRef.current?.newTest();
  }, []);

  const commandItems = useMemo(() => [
    { id: 'new-test', label: 'New test', shortcut: 'Esc', group: 'Test', action: resetTest },
    {
      id: 'toggle-blind',
      label: settings.blindMode ? 'Blind mode: on' : 'Blind mode: off',
      group: 'Test',
      action: () => updateSettings({ blindMode: !settings.blindMode }),
    },
    {
      id: 'toggle-stop-error',
      label: settings.stopOnError === 'letter' ? 'Stop on error: on' : 'Stop on error: off',
      group: 'Test',
      action: () => updateSettings({
        stopOnError: settings.stopOnError === 'letter' ? 'off' : 'letter',
      }),
    },
    {
      id: 'toggle-timer-bar',
      label: settings.showTimerBar ? 'Timer bar: on' : 'Timer bar: off',
      group: 'Test',
      action: () => updateSettings({ showTimerBar: !settings.showTimerBar }),
    },
    { id: 'view-history', label: 'View history', shortcut: 'H', group: 'View', action: () => setShowHistory(true) },
    { id: 'open-settings', label: 'Open settings', shortcut: 'S', group: 'Settings', action: () => setShowSettings(true) },
    { id: 'theme-khmer-night', label: 'Theme: Night', group: 'Theme', action: () => updateSettings({ theme: 'khmer-night' }) },
    { id: 'theme-lotus-light', label: 'Theme: Lotus', group: 'Theme', action: () => updateSettings({ theme: 'lotus-light' }) },
    { id: 'theme-angkor-stone', label: 'Theme: Stone', group: 'Theme', action: () => updateSettings({ theme: 'angkor-stone' }) },
    { id: 'theme-mekong-blue', label: 'Theme: Mekong', group: 'Theme', action: () => updateSettings({ theme: 'mekong-blue' }) },
  ], [resetTest, updateSettings, settings.blindMode, settings.stopOnError, settings.showTimerBar]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup" aria-label="KhmerType">
          <span className="brand-name">KhmerType</span>
          <span className="brand-subtitle">វាយអក្សរខ្មែរ</span>
        </div>

        <nav className="header-actions" aria-label="Primary actions">
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="icon-button"
            aria-label="View history"
            title="History"
          >
            <LuHistory size={18} strokeWidth={1.7} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="icon-button"
            aria-label="Open settings"
            title="Settings"
          >
            <LuSettings size={18} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </nav>
      </header>

      <main className="app-main">
        <div className="typing-stage">
          <ErrorBoundary>
            {mounted && (
              <TypingTest
                settings={settings}
                onResult={handleResult}
                onSettingsChange={updateSettings}
                onFocusReady={(focus) => { focusTypingRef.current = focus; }}
                onControlsReady={(controls) => { testControlsRef.current = controls; }}
              />
            )}
          </ErrorBoundary>
        </div>
      </main>

      <footer className="footer-hints" aria-label="Keyboard shortcuts">
        <span className="kbd-hint"><kbd>esc</kbd> reset</span>
        <span className="kbd-hint"><kbd>ctrl</kbd> + <kbd>k</kbd> menu</span>
        <span className="kbd-hint"><kbd>h</kbd> history</span>
        <span className="kbd-hint"><kbd>s</kbd> settings</span>
        <span className="kbd-hint"><kbd>ctrl</kbd> + <kbd>enter</kbd> finish test</span>
      </footer>

      <ErrorBoundary>
        <ResultModal
          open={showResult}
          stats={lastResult?.stats ?? null}
          mode={lastResult?.mode ?? 'time'}
          replay={lastResult?.replay}
          rawInput={lastResult?.rawInput}
          gpmSamples={lastResult?.gpmSamples}
          isPersonalBest={isPersonalBest}
          onRetry={() => { setShowResult(false); testControlsRef.current?.retryTest(); }}
          onNewTest={() => { setShowResult(false); testControlsRef.current?.newTest(); }}
          onClose={() => { setShowResult(false); returnFocus(); }}
        />
        <HistoryList
          open={showHistory}
          onClose={() => { setShowHistory(false); returnFocus(); }}
        />
        <SettingsPanel
          open={showSettings}
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => { setShowSettings(false); returnFocus(); }}
        />
        <CommandMenu
          open={showCommand}
          onClose={() => { setShowCommand(false); returnFocus(); }}
          items={commandItems}
        />
      </ErrorBoundary>
    </div>
  );
}
