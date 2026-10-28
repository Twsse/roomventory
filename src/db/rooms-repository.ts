import type { Db } from './migrations';

export type Room = {
  id: number;
  name: string;
  notes: string;
  widthMm: number | null;
  lengthMm: number | null;
};

/** `itemCount` counts both furniture and list entries in the room. */
export type RoomSummary = Room & { itemCount: number };

type RoomRow = {
  id: number;
  name: string;
  notes: string;
  width_mm: number | null;
  length_mm: number | null;
};

function toRoom(row: RoomRow): Room {
  return {
    id: row.id,
    name: row.name,
    notes: row.notes,
    widthMm: row.width_mm,
    lengthMm: row.length_mm,
  };
}

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') throw new Error('Room name cannot be empty');
  return trimmed;
}

export async function listRooms(db: Db): Promise<RoomSummary[]> {
  const rows = await db.getAllAsync<RoomRow & { item_count: number }>(
    `SELECT r.id, r.name, r.notes, r.width_mm, r.length_mm,
            (SELECT COUNT(*) FROM items i WHERE i.room_id = r.id) +
            (SELECT COUNT(*) FROM list_entries e WHERE e.room_id = r.id) AS item_count
       FROM rooms r
      ORDER BY r.name COLLATE NOCASE, r.id`,
  );
  return rows.map((row) => ({ ...toRoom(row), itemCount: row.item_count }));
}

export async function getRoom(db: Db, id: number): Promise<Room | null> {
  const row = await db.getFirstAsync<RoomRow>(
    'SELECT id, name, notes, width_mm, length_mm FROM rooms WHERE id = ?',
    id,
  );
  return row ? toRoom(row) : null;
}

export async function createRoom(db: Db, name: string): Promise<number> {
  const result = await db.runAsync('INSERT INTO rooms (name) VALUES (?)', cleanName(name));
  return result.lastInsertRowId;
}

export async function renameRoom(db: Db, id: number, name: string): Promise<void> {
  await db.runAsync(
    "UPDATE rooms SET name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
    cleanName(name),
    id,
  );
}

/** Deletes the room and its layouts. Items in the room are kept, without a room. */
export async function deleteRoom(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM rooms WHERE id = ?', id);
}

/** Sets the floor size used by the planner; null clears a side. */
export async function setRoomSize(
  db: Db,
  id: number,
  widthMm: number | null,
  lengthMm: number | null,
): Promise<void> {
  for (const mm of [widthMm, lengthMm]) {
    if (mm !== null && (!Number.isInteger(mm) || mm <= 0)) {
      throw new Error('Room size must be whole, positive millimetres');
    }
  }
  await db.runAsync(
    `UPDATE rooms SET width_mm = ?, length_mm = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?`,
    widthMm,
    lengthMm,
    id,
  );
}
