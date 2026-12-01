/**
 * @jest-environment node
 */
import { getSchemaVersion, migrate, migrations, SCHEMA_VERSION } from './migrations';
import { loadSettings, saveSetting } from './settings-repository';
import { createTestDb } from './testing/test-db';

describe('migrate', () => {
  it('creates the schema on a fresh database', async () => {
    const db = createTestDb();
    await migrate(db);
    expect(await getSchemaVersion(db)).toBe(SCHEMA_VERSION);
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual(
      expect.arrayContaining([
        'items',
        'item_photos',
        'layout_items',
        'layouts',
        'list_entries',
        'list_entry_photos',
        'lists',
        'rooms',
        'settings',
      ]),
    );
    db.close();
  });

  it('is idempotent', async () => {
    const db = createTestDb();
    await migrate(db);
    await migrate(db);
    expect(await getSchemaVersion(db)).toBe(SCHEMA_VERSION);
    db.close();
  });

  it('refuses a database newer than the app', async () => {
    const db = createTestDb();
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION + 1}`);
    await expect(migrate(db)).rejects.toThrow(/newer than this app/);
    db.close();
  });

  it('gives rooms that existed before v5 a colour each', async () => {
    const db = createTestDb();
    for (const sql of migrations.slice(0, 4)) await db.execAsync(sql);
    await db.execAsync(`PRAGMA user_version = 4`);
    await db.execAsync("INSERT INTO rooms (name) VALUES ('A'), ('B'), ('C')");
    await migrate(db);
    const rows = await db.getAllAsync<{ color: string }>('SELECT color FROM rooms ORDER BY id');
    expect(rows.map((row) => row.color)).toEqual(['terracotta', 'ochre', 'sage']);
    db.close();
  });
});

describe('settings', () => {
  it('defaults to metric and persists changes', async () => {
    const db = createTestDb();
    await migrate(db);
    expect((await loadSettings(db)).units).toBe('metric');
    await saveSetting(db, 'units', 'imperial');
    expect((await loadSettings(db)).units).toBe('imperial');
    expect((await loadSettings(db)).furnitureView).toBe('list');
    await saveSetting(db, 'furnitureView', 'grid');
    expect((await loadSettings(db)).furnitureView).toBe('grid');
    db.close();
  });
});
