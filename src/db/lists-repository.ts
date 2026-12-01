import { nextAccent, toAccentName, type AccentName } from '@/domain/colors';
import {
  cleanFields,
  parseStoredFields,
  suggestedLabels,
  type EntryField,
} from '@/domain/entry-fields';

import type { Db } from './migrations';

export type List = { id: number; name: string; color: AccentName };

type ListRow = { id: number; name: string; color: string };

function toList(row: ListRow): List {
  return { id: row.id, name: row.name, color: toAccentName(row.color) };
}

export type ListSummary = List & { entryCount: number };

export type ListEntry = {
  id: number;
  listId: number;
  listName: string;
  listColor: AccentName;
  roomId: number | null;
  roomName: string | null;
  /** The room's colour, or null without a room. */
  roomColor: AccentName | null;
  name: string;
  notes: string;
  fields: EntryField[];
  /** The first photo's stored value, or null without photos. */
  photoUri: string | null;
};

/** Everything the user can edit on a list entry. */
export type ListEntryInput = {
  listId: number;
  roomId: number | null;
  name: string;
  notes: string;
  fields: EntryField[];
};

type EntryRow = {
  id: number;
  list_id: number;
  list_name: string;
  list_color: string;
  room_id: number | null;
  room_name: string | null;
  room_color: string | null;
  name: string;
  notes: string;
  fields: string;
  photo_uri: string | null;
};

const SELECT_ENTRIES = `
  SELECT e.id, e.list_id, l.name AS list_name, l.color AS list_color,
         e.room_id, r.name AS room_name, r.color AS room_color, e.name, e.notes, e.fields,
         (SELECT p.uri FROM list_entry_photos p WHERE p.entry_id = e.id
           ORDER BY p.sort_order, p.id LIMIT 1) AS photo_uri
    FROM list_entries e
    JOIN lists l ON l.id = e.list_id
    LEFT JOIN rooms r ON r.id = e.room_id`;

function toEntry(row: EntryRow): ListEntry {
  return {
    id: row.id,
    listId: row.list_id,
    listName: row.list_name,
    listColor: toAccentName(row.list_color),
    roomId: row.room_id,
    roomName: row.room_name,
    roomColor: row.room_color === null ? null : toAccentName(row.room_color),
    name: row.name,
    notes: row.notes,
    fields: parseStoredFields(row.fields),
    photoUri: row.photo_uri,
  };
}

function cleanName(name: string, what: string): string {
  const trimmed = name.trim();
  if (trimmed === '') throw new Error(`${what} name cannot be empty`);
  return trimmed;
}

function toEntryParams(input: ListEntryInput) {
  return [
    input.listId,
    input.roomId,
    cleanName(input.name, 'Entry'),
    input.notes.trim(),
    JSON.stringify(cleanFields(input.fields)),
  ] as const;
}

export async function listLists(db: Db): Promise<ListSummary[]> {
  const rows = await db.getAllAsync<ListRow & { entry_count: number }>(
    `SELECT l.id, l.name, l.color,
            (SELECT COUNT(*) FROM list_entries e WHERE e.list_id = l.id) AS entry_count
       FROM lists l
      ORDER BY l.name COLLATE NOCASE, l.id`,
  );
  return rows.map((row) => ({ ...toList(row), entryCount: row.entry_count }));
}

export async function getList(db: Db, id: number): Promise<List | null> {
  const row = await db.getFirstAsync<ListRow>('SELECT id, name, color FROM lists WHERE id = ?', id);
  return row ? toList(row) : null;
}

/** New lists get the least-used colour, so neighbouring lists tend to differ. */
export async function createList(db: Db, name: string): Promise<number> {
  const used = await db.getAllAsync<{ color: string }>('SELECT color FROM lists');
  const result = await db.runAsync(
    'INSERT INTO lists (name, color) VALUES (?, ?)',
    cleanName(name, 'List'),
    nextAccent(used.map((row) => row.color)),
  );
  return result.lastInsertRowId;
}

export async function setListColor(db: Db, id: number, color: AccentName): Promise<void> {
  await db.runAsync(
    "UPDATE lists SET color = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
    color,
    id,
  );
}

export async function renameList(db: Db, id: number, name: string): Promise<void> {
  await db.runAsync(
    "UPDATE lists SET name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
    cleanName(name, 'List'),
    id,
  );
}

/** Deletes the list together with all its entries. */
export async function deleteList(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM lists WHERE id = ?', id);
}

export async function listEntries(
  db: Db,
  filter: { listId?: number; roomId?: number } = {},
): Promise<ListEntry[]> {
  const where: string[] = [];
  const params: number[] = [];
  if (filter.listId !== undefined) {
    where.push('e.list_id = ?');
    params.push(filter.listId);
  }
  if (filter.roomId !== undefined) {
    where.push('e.room_id = ?');
    params.push(filter.roomId);
  }
  const rows = await db.getAllAsync<EntryRow>(
    `${SELECT_ENTRIES} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY e.name COLLATE NOCASE, e.id`,
    ...params,
  );
  return rows.map(toEntry);
}

export async function getEntry(db: Db, id: number): Promise<ListEntry | null> {
  const row = await db.getFirstAsync<EntryRow>(`${SELECT_ENTRIES} WHERE e.id = ?`, id);
  return row ? toEntry(row) : null;
}

/** Field labels used in a list, most common first; new entries start with these. */
export async function getListFieldLabels(db: Db, listId: number): Promise<string[]> {
  const rows = await db.getAllAsync<{ fields: string }>(
    'SELECT fields FROM list_entries WHERE list_id = ? ORDER BY id',
    listId,
  );
  return suggestedLabels(rows.map((row) => parseStoredFields(row.fields)));
}

export async function createEntry(db: Db, input: ListEntryInput): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO list_entries (list_id, room_id, name, notes, fields) VALUES (?, ?, ?, ?, ?)',
    ...toEntryParams(input),
  );
  return result.lastInsertRowId;
}

export async function updateEntry(db: Db, id: number, input: ListEntryInput): Promise<void> {
  await db.runAsync(
    `UPDATE list_entries
        SET list_id = ?, room_id = ?, name = ?, notes = ?, fields = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?`,
    ...toEntryParams(input),
    id,
  );
}

export async function deleteEntry(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM list_entries WHERE id = ?', id);
}
