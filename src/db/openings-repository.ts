import type { Opening } from '@/domain/openings';

import type { Db } from './migrations';

/** A door or window, stored per room so every layout of the room shows it. */
export type RoomOpening = Opening & { roomId: number };

export type OpeningInput = Omit<Opening, 'id'>;

type OpeningRow = {
  id: number;
  room_id: number;
  kind: Opening['kind'];
  wall: Opening['wall'];
  offset_mm: number;
  width_mm: number;
  hinge: Opening['hinge'];
  swing: Opening['swing'];
};

const COLUMNS = 'id, room_id, kind, wall, offset_mm, width_mm, hinge, swing';

function toOpening(row: OpeningRow): RoomOpening {
  return {
    id: row.id,
    roomId: row.room_id,
    kind: row.kind,
    wall: row.wall,
    offsetMm: row.offset_mm,
    widthMm: row.width_mm,
    hinge: row.hinge,
    swing: row.swing,
  };
}

function params(input: OpeningInput) {
  if (input.widthMm <= 0) throw new Error('Opening width must be positive');
  return [
    input.kind,
    input.wall,
    Math.max(Math.round(input.offsetMm), 0),
    Math.round(input.widthMm),
    input.hinge,
    input.swing,
  ] as const;
}

export async function listOpenings(db: Db, roomId: number): Promise<RoomOpening[]> {
  const rows = await db.getAllAsync<OpeningRow>(
    `SELECT ${COLUMNS} FROM room_openings WHERE room_id = ? ORDER BY id`,
    roomId,
  );
  return rows.map(toOpening);
}

/** Every room's openings, e.g. for drawing layout thumbnails. */
export async function listAllOpenings(db: Db): Promise<RoomOpening[]> {
  const rows = await db.getAllAsync<OpeningRow>(`SELECT ${COLUMNS} FROM room_openings ORDER BY id`);
  return rows.map(toOpening);
}

export async function addOpening(db: Db, roomId: number, input: OpeningInput): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO room_openings (room_id, kind, wall, offset_mm, width_mm, hinge, swing)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    roomId,
    ...params(input),
  );
  return result.lastInsertRowId;
}

export async function updateOpening(db: Db, opening: Opening): Promise<void> {
  await db.runAsync(
    `UPDATE room_openings
        SET kind = ?, wall = ?, offset_mm = ?, width_mm = ?, hinge = ?, swing = ?
      WHERE id = ?`,
    ...params(opening),
    opening.id,
  );
}

export async function deleteOpening(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM room_openings WHERE id = ?', id);
}
