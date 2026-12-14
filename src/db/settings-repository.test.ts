/**
 * @jest-environment node
 */
import { migrate } from './migrations';
import { defaultSettings, loadSettings, saveSetting } from './settings-repository';
import { createTestDb } from './testing/test-db';

async function setup() {
  const db = createTestDb();
  await migrate(db);
  return db;
}

describe('settings repository', () => {
  it('starts with the defaults', async () => {
    const db = await setup();
    expect(await loadSettings(db)).toEqual(defaultSettings);
    db.close();
  });

  it('overwrites a setting saved twice', async () => {
    const db = await setup();
    await saveSetting(db, 'units', 'imperial');
    await saveSetting(db, 'units', 'metric');
    expect((await loadSettings(db)).units).toBe('metric');
    expect(await db.getAllAsync('SELECT key FROM settings')).toEqual([{ key: 'units' }]);
    db.close();
  });

  it('falls back to the defaults for unknown stored values', async () => {
    const db = await setup();
    await db.execAsync(`
      INSERT INTO settings (key, value) VALUES ('units', 'cubits'), ('furnitureView', 'map');
    `);
    expect(await loadSettings(db)).toEqual(defaultSettings);
    db.close();
  });
});
