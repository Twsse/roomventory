import type { Db } from './migrations';

/** What a photo belongs to: a piece of furniture (`items`) or a list entry. */
export type PhotoOwner = { kind: 'item' | 'entry'; id: number };

/** `uri` is what photo storage returned: a relative file path on native, a data URI on web. */
export type Photo = { id: number; uri: string };

// Table and column names are fixed strings, never user input.
const tables = {
  item: { table: 'item_photos', column: 'item_id' },
  entry: { table: 'list_entry_photos', column: 'entry_id' },
} as const;

export async function listPhotos(db: Db, owner: PhotoOwner): Promise<Photo[]> {
  const { table, column } = tables[owner.kind];
  return db.getAllAsync<Photo>(
    `SELECT id, uri FROM ${table} WHERE ${column} = ? ORDER BY sort_order, id`,
    owner.id,
  );
}

export async function addPhoto(db: Db, owner: PhotoOwner, uri: string): Promise<number> {
  const { table, column } = tables[owner.kind];
  const result = await db.runAsync(
    `INSERT INTO ${table} (${column}, uri, sort_order)
     VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM ${table} WHERE ${column} = ?))`,
    owner.id,
    uri,
    owner.id,
  );
  return result.lastInsertRowId;
}

export async function deletePhoto(
  db: Db,
  kind: PhotoOwner['kind'],
  photoId: number,
): Promise<void> {
  await db.runAsync(`DELETE FROM ${tables[kind].table} WHERE id = ?`, photoId);
}

/** Every photo URI still referenced, used to clean up files left behind by deletes. */
export async function listAllPhotoUris(db: Db): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ uri: string }>(
    'SELECT uri FROM item_photos UNION SELECT uri FROM list_entry_photos',
  );
  return new Set(rows.map((row) => row.uri));
}
