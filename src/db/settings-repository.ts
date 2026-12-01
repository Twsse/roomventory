import type { UnitSystem } from '@/domain/units';

import type { Db } from './migrations';

export type FurnitureView = 'list' | 'grid';

export type Settings = {
  units: UnitSystem;
  /** How the Furniture tab shows items. */
  furnitureView: FurnitureView;
};

export const defaultSettings: Settings = {
  units: 'metric',
  furnitureView: 'list',
};

export async function loadSettings(db: Db): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
  );
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return {
    units: stored.units === 'imperial' ? 'imperial' : defaultSettings.units,
    furnitureView: stored.furnitureView === 'grid' ? 'grid' : defaultSettings.furnitureView,
  };
}

export async function saveSetting<K extends keyof Settings>(
  db: Db,
  key: K,
  value: Settings[K],
): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    String(value),
  );
}
