/**
 * @jest-environment node
 */
import {
  backupColumns,
  BackupError,
  createBackup,
  deleteAllData,
  parseBackup,
  restoreBackup,
  type PhotoCodec,
} from './backup';
import { migrate, SCHEMA_VERSION, type Db } from './migrations';
import { createTestDb } from './testing/test-db';

const png = 'data:image/png;base64,iVBORw0KGgo=';

/** Stands in for device storage: stored values are "file:<n>", backed by a map. */
function fakePhotos(): PhotoCodec & { files: Map<string, string> } {
  const files = new Map<string, string>();
  return {
    files,
    async toDataUri(stored) {
      const data = files.get(stored);
      if (!data) throw new Error('missing file');
      return data;
    },
    async fromDataUri(dataUri) {
      const stored = `file:${files.size + 1}`;
      files.set(stored, dataUri);
      return stored;
    },
  };
}

async function setup() {
  const db = createTestDb();
  await migrate(db);
  return db;
}

async function fill(db: Db, photos: ReturnType<typeof fakePhotos>) {
  photos.files.set('file:a', png);
  await db.execAsync(`
    INSERT INTO rooms (id, name, width_mm, length_mm, color, floor) VALUES (1, 'Living', 4000, 5000, 'teal', 'wood');
    INSERT INTO room_openings (id, room_id, kind, wall, offset_mm, width_mm) VALUES (1, 1, 'door', 'top', 300, 900);
    INSERT INTO room_fixtures (id, room_id, kind, x_mm, y_mm, width_mm, depth_mm) VALUES (1, 1, 'sink', 500, 300, 600, 500);
    INSERT INTO items (id, room_id, name, tags, width_mm, depth_mm, height_mm, shape, on_top, piece_type)
      VALUES (7, 1, 'Sofa', 'blue,big', 2000, 900, 800, 'l-left', 0, 'seating');
    INSERT INTO item_photos (id, item_id, uri) VALUES (1, 7, 'file:a');
    INSERT INTO layouts (id, room_id, name) VALUES (3, 1, 'Cosy');
    INSERT INTO layout_items (id, layout_id, item_id, label, width_mm, depth_mm, x_mm, y_mm, rotation_deg, stack_order)
      VALUES (1, 3, 7, 'Sofa', 2000, 900, 100, 200, 90, 2);
    INSERT INTO lists (id, name, color) VALUES (2, 'Tech', 'plum');
    INSERT INTO list_entries (id, list_id, room_id, name, fields) VALUES (5, 2, 1, 'TV', '[{"label":"Size","value":"55"}]');
    INSERT INTO list_entry_photos (id, entry_id, uri) VALUES (1, 5, 'file:missing');
    INSERT INTO settings (key, value) VALUES ('units', 'imperial');
  `);
}

async function dump(db: Db) {
  const tables = Object.keys(backupColumns);
  const rows: Record<string, unknown[]> = {};
  for (const table of tables) {
    rows[table] = (await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table}`)).map(
      ({ uri: _uri, ...rest }) => rest,
    );
  }
  return rows;
}

describe('backup', () => {
  it('covers every column of every table', async () => {
    const db = await setup();
    for (const [table, columns] of Object.entries(backupColumns)) {
      const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
      expect(columns.sort()).toEqual(info.map((column) => column.name).sort());
    }
    db.close();
  });

  it('round-trips all data through JSON into another database', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const photos = fakePhotos();
    const source = await setup();
    await fill(source, photos);
    const backup = await createBackup(source, photos);
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION);
    // The entry photo's file is gone, so it is left out rather than failing the export.
    expect(backup.tables.list_entry_photos).toEqual([]);
    expect(backup.tables.item_photos[0].uri).toBe(png);

    const target = await setup();
    await target.execAsync(`INSERT INTO rooms (id, name) VALUES (99, 'Old room')`);
    const summary = await restoreBackup(
      target,
      parseBackup(JSON.parse(JSON.stringify(backup))),
      photos,
    );

    expect(summary).toEqual({ rooms: 1, furniture: 1, lists: 1, photos: 1 });
    await source.runAsync('DELETE FROM list_entry_photos');
    expect(await dump(target)).toEqual(await dump(source));
    const restoredPhoto = await target.getFirstAsync<{ uri: string }>(
      'SELECT uri FROM item_photos',
    );
    expect(photos.files.get(restoredPhoto!.uri)).toBe(png);
    source.close();
    target.close();
  });

  it('fills in columns that older backups do not have', async () => {
    const backup = parseBackup({
      format: 'roomventory-backup',
      schemaVersion: 1,
      tables: {
        rooms: [{ id: 1, name: 'Hall', width_mm: null, length_mm: null }],
        items: [{ id: 1, room_id: 1, name: 'Bench' }],
      },
    });
    const db = await setup();
    await restoreBackup(db, backup, fakePhotos());
    const item = await db.getFirstAsync<Record<string, unknown>>('SELECT * FROM items');
    expect(item).toMatchObject({ name: 'Bench', shape: 'rect', on_top: 0, piece_type: null });
    expect(await db.getFirstAsync('SELECT color, floor FROM rooms')).toEqual({
      color: 'sage',
      floor: 'plain',
    });
    db.close();
  });

  it('refuses files that are not backups, newer backups and damaged ones', () => {
    expect(() => parseBackup({ hello: 'world' })).toThrow('not a Roomventory backup');
    expect(() =>
      parseBackup({ format: 'roomventory-backup', schemaVersion: SCHEMA_VERSION + 1, tables: {} }),
    ).toThrow('newer version');
    expect(() =>
      parseBackup({
        format: 'roomventory-backup',
        schemaVersion: SCHEMA_VERSION,
        tables: { rooms: [{ id: 1, name: 'Hall', floor: 'lava' }] },
      }),
    ).toThrow(BackupError);
  });

  it('changes nothing when a restore fails part-way', async () => {
    const db = await setup();
    await db.execAsync(`INSERT INTO rooms (id, name) VALUES (1, 'Keep me')`);
    const backup = parseBackup({
      format: 'roomventory-backup',
      schemaVersion: SCHEMA_VERSION,
      // The layout points at a room the backup does not have.
      tables: { layouts: [{ id: 1, room_id: 42, name: 'Orphan' }] },
    });
    await expect(restoreBackup(db, backup, fakePhotos())).rejects.toThrow('nothing was changed');
    expect(await db.getAllAsync('SELECT name FROM rooms')).toEqual([{ name: 'Keep me' }]);
    db.close();
  });

  it('deletes all data but keeps the settings', async () => {
    const db = await setup();
    await fill(db, fakePhotos());
    await deleteAllData(db);
    for (const table of Object.keys(backupColumns)) {
      const { count } = (await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count FROM ${table}`,
      ))!;
      expect([table, count]).toEqual([table, table === 'settings' ? 1 : 0]);
    }
    db.close();
  });
});
