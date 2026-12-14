import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';

import { useDb } from '@/db/database-provider';
import {
  defaultSettings,
  loadSettings,
  saveSetting,
  type Settings,
} from '@/db/settings-repository';

type SettingsContextValue = {
  settings: Settings;
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => Promise<void>;
  /** Reads the settings again, after a backup restore replaced them. */
  reloadSettings: () => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: PropsWithChildren) {
  const db = useDb();
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  const reloadSettings = useCallback(async () => setSettings(await loadSettings(db)), [db]);

  useEffect(() => {
    loadSettings(db).then(setSettings);
  }, [db]);

  const updateSetting = useCallback<SettingsContextValue['updateSetting']>(
    async (key, value) => {
      setSettings((current) => ({ ...current, [key]: value }));
      await saveSetting(db, key, value);
    },
    [db],
  );

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, reloadSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside SettingsProvider');
  return value;
}
