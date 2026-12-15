/**
 * Shared set-up for screen tests. Jest hoists `jest.mock` calls to the top of each test
 * file, so the files call it themselves and point the factories here, e.g.
 *
 *   jest.mock('expo-router', () =>
 *     jest.requireActual<typeof import('@/testing/screen-test-utils')>(
 *       '@/testing/screen-test-utils').expoRouterMock);
 *
 * and the same for `dbMock` (@/db/database-provider) and `settingsMock`
 * (@/features/settings/settings-context).
 *
 * Screens then run against a real in-memory database, with navigation recorded instead
 * of performed.
 */
import { useEffect } from 'react';

import { migrate, type Db } from '@/db/migrations';
import { createTestDb } from '@/db/testing/test-db';
import { defaultSettings, type Settings } from '@/db/settings-repository';

type TestDb = Db & { close(): void };

const state: { db: TestDb | null; params: Record<string, string>; settings: Settings } = {
  db: null,
  params: {},
  settings: defaultSettings,
};

export const router = {
  back: jest.fn(),
  replace: jest.fn(),
  push: jest.fn(),
  dismissTo: jest.fn(),
  canGoBack: jest.fn(() => true),
};

export const expoRouterMock = {
  router,
  Stack: { Screen: () => null },
  useLocalSearchParams: () => state.params,
  // A rendered test screen counts as focused once, like a screen opened by navigation.
  useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
};

export const dbMock = {
  useDb: () => {
    if (!state.db) throw new Error('Call setUpScreen() before rendering');
    return state.db;
  },
};

export const settingsMock = {
  useSettings: () => ({
    settings: state.settings,
    updateSetting: jest.fn(),
    reloadSettings: jest.fn(),
  }),
};

/** A fresh, migrated database and route params for the next render. */
export async function setUpScreen(
  params: Record<string, string> = {},
  settings: Partial<Settings> = {},
): Promise<TestDb> {
  state.db?.close();
  state.db = createTestDb();
  await migrate(state.db);
  state.params = params;
  state.settings = { ...defaultSettings, ...settings };
  jest.clearAllMocks();
  return state.db;
}

/** Changes the route params, e.g. to an id created after setUpScreen(). */
export function setParams(params: Record<string, string>): void {
  state.params = params;
}

export function tearDownScreen(): void {
  state.db?.close();
  state.db = null;
}
