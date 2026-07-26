'use client';

import { useState, useEffect, useCallback } from 'react';
import { UserSettings } from '@/types/settings';
import { DEFAULT_SETTINGS, applyTheme } from '@/lib/themes';
import { storage } from '@/lib/storage';

export function useSettings(): {
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => void;
  mounted: boolean;
} {
  // Initialize to DEFAULT_SETTINGS to avoid hydration mismatch
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [mounted, setMounted] = useState<boolean>(false);

  // On mount: load persisted settings, merge with defaults, apply theme
  useEffect(() => {
    const persisted = storage.getSettings();
    const merged: UserSettings = { ...DEFAULT_SETTINGS, ...persisted };
    setSettings(merged);
    applyTheme(merged.theme);
    setMounted(true);
  }, []);

  const updateSettings = useCallback(
    (partial: Partial<UserSettings>) => {
      setSettings((prev) => {
        const merged: UserSettings = { ...prev, ...partial };
        storage.saveSettings(merged);
        if (partial.theme !== undefined && partial.theme !== prev.theme) {
          applyTheme(partial.theme);
        }
        return merged;
      });
    },
    [],
  );

  return { settings, updateSettings, mounted };
}
