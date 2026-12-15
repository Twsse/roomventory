import { z } from 'zod';

import { SCHEMA_VERSION, type Db, type SqlParam } from './migrations';

/**
 * Full backups as JSON: every table's rows, with photos embedded as data URIs so a backup
 * made on one device (or on web) restores on another. Restoring replaces all data.
 *
 * Rows keep their database column names and ids, so references between tables survive.
 * Columns added by later migrations are optional here with the database default, so a
 * backup from an older app version still restores; one from a newer version is refused.
 */

export const BACKUP_FORMAT = 'roomventory-backup';

const id = z.number().int().positive();
const optionalId = id.nullable();
const mm = z.number().int();
const optionalMm = mm.nullable().default(null);
const flag = z.union([z.literal(0), z.literal(1)]).default(0);
const timestamp = z.string().optional();
const pieceType = z
  .enum(['seating', 'table', 'bed', 'storage', 'decor', 'other'])
  .nullable()
  .default(null);
const shape = z.enum(['rect', 'round', 'l-left', 'l-right']).default('rect');

const room = z.object({
  id,
  name: z.string(),
  notes: z.string().default(''),
  width_mm: optionalMm,
  length_mm: optionalMm,
  color: z.string().default('sage'),
  floor: z.enum(['plain', 'wood', 'tiles', 'carpet', 'stone']).default('plain'),
  created_at: timestamp,
  updated_at: timestamp,
});

const item = z.object({
  id,
  room_id: optionalId,
  category: z.string().default('general'),
  name: z.string(),
  location_detail: z.string().default(''),
  notes: z.string().default(''),
  tags: z.string().default(''),
  width_mm: optionalMm,
  depth_mm: optionalMm,
  height_mm: optionalMm,
  attributes: z.string().default('{}'),
  can_overlap: flag,
  floor_covering: flag,
  on_top: flag,
  piece_type: pieceType,
  shape,
  arm_mm: optionalMm,
  extra_width_mm: optionalMm,
  extra_depth_mm: optionalMm,
  created_at: timestamp,
  updated_at: timestamp,
});

/** In a backup a photo is always a data URI, whatever the device stored. */
const photoData = z.string().regex(/^data:image\/[\w.+-]+;base64,/, 'Photo is not an image');

const itemPhoto = z.object({
  id,
  item_id: id,
  uri: photoData,
  sort_order: z.number().int().default(0),
  created_at: timestamp,
});

const layout = z.object({
  id,
  room_id: id,
  name: z.string(),
  created_at: timestamp,
  updated_at: timestamp,
});

const layoutItem = z.object({
  id,
  layout_id: id,
  item_id: optionalId,
  label: z.string(),
  width_mm: mm,
  depth_mm: mm,
  height_mm: optionalMm,
  x_mm: mm,
  y_mm: mm,
  rotation_deg: z.number().default(0),
  color: z.string().nullable().default(null),
  can_overlap: flag,
  floor_covering: flag,
  on_top: flag,
  stack_order: z.number().int().default(0),
  piece_type: pieceType,
  shape,
  arm_mm: optionalMm,
  extra_width_mm: optionalMm,
  extra_depth_mm: optionalMm,
});

const opening = z.object({
  id,
  room_id: id,
  kind: z.enum(['door', 'window']),
  wall: z.enum(['top', 'right', 'bottom', 'left']),
  offset_mm: mm,
  width_mm: mm,
  hinge: z.enum(['start', 'end']).default('start'),
  swing: z.enum(['in', 'out']).default('in'),
});

const fixture = z.object({
  id,
  room_id: id,
  kind: z.enum([
    'counter',
    'sink',
    'stove',
    'fridge',
    'toilet',
    'washbasin',
    'bathtub',
    'shower',
    'other',
  ]),
  label: z.string().nullable().default(null),
  x_mm: mm,
  y_mm: mm,
  width_mm: mm,
  depth_mm: mm,
  rotation_deg: z.number().default(0),
});

const list = z.object({
  id,
  name: z.string(),
  color: z.string().default('sage'),
  created_at: timestamp,
  updated_at: timestamp,
});

const listEntry = z.object({
  id,
  list_id: id,
  room_id: optionalId,
  name: z.string(),
  notes: z.string().default(''),
  fields: z.string().default('[]'),
  created_at: timestamp,
  updated_at: timestamp,
});

const entryPhoto = z.object({
  id,
  entry_id: id,
  uri: photoData,
  sort_order: z.number().int().default(0),
  created_at: timestamp,
});

const setting = z.object({ key: z.string(), value: z.string() });

/** Tables in the order they are filled: every row's references come before it. */
const tableSchemas = {
  rooms: room,
  room_openings: opening,
  room_fixtures: fixture,
  items: item,
  item_photos: itemPhoto,
  layouts: layout,
  layout_items: layoutItem,
  lists: list,
  list_entries: listEntry,
  list_entry_photos: entryPhoto,
  settings: setting,
} as const;

type TableName = keyof typeof tableSchemas;
const tableNames = Object.keys(tableSchemas) as TableName[];

/** The columns a backup carries per table, so tests can check new migrations are covered. */
export const backupColumns: Record<TableName, string[]> = Object.fromEntries(
  tableNames.map((name) => [name, Object.keys(tableSchemas[name].shape)]),
) as Record<TableName, string[]>;

const tablesSchema = z.object(
  Object.fromEntries(tableNames.map((name) => [name, z.array(tableSchemas[name]).default([])])) as {
    [K in TableName]: z.ZodDefault<z.ZodArray<(typeof tableSchemas)[K]>>;
  },
);

export type BackupTables = z.infer<typeof tablesSchema>;

export type Backup = {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  tables: BackupTables;
};

/** Thrown for files that are not a backup this app can restore; the message is for users. */
export class BackupError extends Error {
  name = 'BackupError';
}

const headerSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.number().int().positive(),
});

/** Checks a parsed JSON value and returns it as a backup, or throws a BackupError. */
export function parseBackup(json: unknown): Backup {
  const header = headerSchema.safeParse(json);
  if (!header.success) throw new BackupError('This file is not a Roomventory backup.');
  if (header.data.schemaVersion > SCHEMA_VERSION) {
    throw new BackupError(
      'This backup was made by a newer version of Roomventory. Update the app to restore it.',
    );
  }
  const body = z
    .object({ exportedAt: z.string().default(''), tables: tablesSchema })
    .safeParse(json);
  if (!body.success) {
    const issue = body.error.issues[0];
    const where = issue ? ` (${issue.path.join('.')}: ${issue.message})` : '';
    throw new BackupError(`This backup is damaged and cannot be restored${where}.`);
  }
  return {
    format: BACKUP_FORMAT,
    schemaVersion: header.data.schemaVersion,
    exportedAt: body.data.exportedAt,
    tables: body.data.tables,
  };
}

/** Converts between what the device stores for a photo and the data URI in a backup. */
export type PhotoCodec = {
  toDataUri(stored: string): Promise<string>;
  fromDataUri(dataUri: string): Promise<string>;
};

const photoTables = ['item_photos', 'list_entry_photos'] as const;

/** Reads every table into a backup. Photos that can no longer be read are left out. */
export async function createBackup(db: Db, photos: PhotoCodec): Promise<Backup> {
  const tables = {} as Record<TableName, unknown[]>;
  for (const name of tableNames) {
    // Table names are fixed strings, never user input.
    tables[name] = await db.getAllAsync(`SELECT * FROM ${name} ORDER BY rowid`);
  }
  for (const name of photoTables) {
    const rows = tables[name] as { uri: string }[];
    const kept: unknown[] = [];
    for (const row of rows) {
      try {
        kept.push({ ...row, uri: await photos.toDataUri(row.uri) });
      } catch (error) {
        console.warn('Photo left out of backup', row.uri, error);
      }
    }
    tables[name] = kept;
  }
  return {
    format: BACKUP_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    // The rows come straight from tables these schemas describe.
    tables: tables as BackupTables,
  };
}

export type RestoreSummary = { rooms: number; furniture: number; lists: number; photos: number };

/**
 * Replaces all data with the backup's, in one transaction: if anything fails (such as a
 * row pointing at a room the backup lacks) nothing changes. Photos are stored first; any
 * left unused by a failed restore are removed by the usual photo cleanup.
 */
export async function restoreBackup(
  db: Db,
  backup: Backup,
  photos: PhotoCodec,
): Promise<RestoreSummary> {
  const tables = { ...backup.tables };
  for (const name of photoTables) {
    const rows = [];
    for (const row of tables[name]) rows.push({ ...row, uri: await photos.fromDataUri(row.uri) });
    tables[name] = rows as never;
  }

  try {
    await db.withTransactionAsync(async () => {
      await deleteRows(db, tableNames);
      for (const name of tableNames) {
        for (const row of tables[name]) await insertRow(db, name, row);
      }
    });
  } catch (error) {
    throw new BackupError(
      `This backup could not be restored, so nothing was changed. ${errorMessage(error)}`,
    );
  }

  return {
    rooms: tables.rooms.length,
    furniture: tables.items.length,
    lists: tables.lists.length,
    photos: tables.item_photos.length + tables.list_entry_photos.length,
  };
}

/** Deletes the given tables' rows, children before the tables they point at. */
async function deleteRows(db: Db, tables: readonly TableName[]): Promise<void> {
  for (const name of [...tables].reverse()) await db.runAsync(`DELETE FROM ${name}`);
}

/**
 * Deletes all rooms, layouts, furniture, lists and photo rows in one transaction, keeping
 * the settings, so the app is back to its first-visit state. Photo files are left for the
 * usual cleanup of unreferenced files.
 */
export async function deleteAllData(db: Db): Promise<void> {
  await db.withTransactionAsync(() =>
    deleteRows(
      db,
      tableNames.filter((name) => name !== 'settings'),
    ),
  );
}

async function insertRow(db: Db, table: TableName, row: object): Promise<void> {
  // Only keys the schema knows are present, so column names are never user input.
  const entries = Object.entries(row).filter(([, value]) => value !== undefined);
  const columns = entries.map(([column]) => column).join(', ');
  const placeholders = entries.map(() => '?').join(', ');
  await db.runAsync(
    `INSERT INTO ${table} (${columns}) VALUES (${placeholders})`,
    ...entries.map(([, value]) => value as SqlParam),
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
