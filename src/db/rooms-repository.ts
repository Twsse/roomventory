import { nextAccent, toAccentName, type AccentName } from '@/domain/colors';
import { toFloorKind, type FloorKind } from '@/domain/floors';

import type { Db } from './migrations';

export type Room = {
  id: number;
  name: string;
  notes: string;
  widthMm: number | null;
  lengthMm: number | null;
  color: AccentName;
  floor: FloorKind;
};

/** `itemCount` counts both furniture and list entries in the room. */
export type RoomSummary = Room & { itemCount: number };

type RoomRow = {
  id: number;
  name: string;
  notes: string;
  width_mm: number | null;
  length_mm: number | null;
  color: string;
  floor: string;
};

function toRoom(row: RoomRow): Room {
  return {
    id: row.id,
    name: row.name,
    notes: row.notes,
    widthMm: row.width_mm,
    lengthMm: row.length_mm,
    color: toAccentName(row.color),
    floor: toFloorKind(row.floor),
  };
}

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') throw new Error('Room name cannot be empty');
  return trimmed;
}

export async function listRooms(db: Db): Promise<RoomSummary[]> {
  const rows = await db.getAllAsync<RoomRow & { item_count: number }>(
    `SELECT r.id, r.name, r.notes, r.width_mm, r.length_mm, r.color, r.floor,
            (SELECT COUNT(*) FROM items i WHERE i.room_id = r.id) +
            (SELECT COUNT(*) FROM list_entries e WHERE e.room_id = r.id) AS item_count
       FROM rooms r
      ORDER BY r.name COLLATE NOCASE, r.id`,
  );
  return rows.map((row) => ({ ...toRoom(row), itemCount: row.item_count }));
}

export async function getRoom(db: Db, id: number): Promise<Room | null> {
  const row = await db.getFirstAsync<RoomRow>(
    'SELECT id, name, notes, width_mm, length_mm, color, floor FROM rooms WHERE id = ?',
    id,
  );
  return row ? toRoom(row) : null;
}

/** New rooms get the least-used colour, so neighbouring rooms tend to differ. */
export async function createRoom(db: Db, name: string): Promise<number> {
  const used = await db.getAllAsync<{ color: string }>('SELECT color FROM rooms');
  const result = await db.runAsync(
    'INSERT INTO rooms (name, color) VALUES (?, ?)',
    cleanName(name),
    nextAccent(used.map((row) => row.color)),
  );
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

export async function setRoomColor(db: Db, id: number, color: AccentName): Promise<void> {
  await db.runAsync(
    "UPDATE rooms SET color = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
    color,
    id,
  );
}

export async function setRoomFloor(db: Db, id: number, floor: FloorKind): Promise<void> {
  await db.runAsync(
    "UPDATE rooms SET floor = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?",
    floor,
    id,
  );
}
