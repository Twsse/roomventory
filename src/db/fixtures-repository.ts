import { toFixtureKind, type Fixture } from '@/domain/fixtures';

import type { Db } from './migrations';

/** A built-in fixture, stored per room so every layout of the room shows it. */
export type RoomFixture = Fixture & { roomId: number };

export type FixtureInput = Omit<Fixture, 'id'>;

type FixtureRow = {
  id: number;
  room_id: number;
  kind: string;
  label: string | null;
  x_mm: number;
  y_mm: number;
  width_mm: number;
  depth_mm: number;
  rotation_deg: number;
};

const COLUMNS = 'id, room_id, kind, label, x_mm, y_mm, width_mm, depth_mm, rotation_deg';

function toFixture(row: FixtureRow): RoomFixture {
  return {
    id: row.id,
    roomId: row.room_id,
    kind: toFixtureKind(row.kind),
    label: row.label,
    xMm: row.x_mm,
    yMm: row.y_mm,
    widthMm: row.width_mm,
    depthMm: row.depth_mm,
    rotationDeg: row.rotation_deg,
  };
}

function params(input: FixtureInput) {
  if (input.widthMm <= 0 || input.depthMm <= 0) throw new Error('Fixture size must be positive');
  if (!Number.isFinite(input.rotationDeg)) throw new Error('Fixture rotation must be a number');
  return [
    input.kind,
    input.label?.trim() || null,
    Math.round(input.xMm),
    Math.round(input.yMm),
    Math.round(input.widthMm),
    Math.round(input.depthMm),
    input.rotationDeg,
  ] as const;
}

export async function listFixtures(db: Db, roomId: number): Promise<RoomFixture[]> {
  const rows = await db.getAllAsync<FixtureRow>(
    `SELECT ${COLUMNS} FROM room_fixtures WHERE room_id = ? ORDER BY id`,
    roomId,
  );
  return rows.map(toFixture);
}

/** Every room's fixtures, e.g. for drawing layout thumbnails. */
export async function listAllFixtures(db: Db): Promise<RoomFixture[]> {
  const rows = await db.getAllAsync<FixtureRow>(`SELECT ${COLUMNS} FROM room_fixtures ORDER BY id`);
  return rows.map(toFixture);
}

export async function addFixture(db: Db, roomId: number, input: FixtureInput): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO room_fixtures
            (room_id, kind, label, x_mm, y_mm, width_mm, depth_mm, rotation_deg)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    roomId,
    ...params(input),
  );
  return result.lastInsertRowId;
}

export async function updateFixture(db: Db, fixture: Fixture): Promise<void> {
  await db.runAsync(
    `UPDATE room_fixtures
        SET kind = ?, label = ?, x_mm = ?, y_mm = ?, width_mm = ?, depth_mm = ?, rotation_deg = ?
      WHERE id = ?`,
    ...params(fixture),
    fixture.id,
  );
}

export async function deleteFixture(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM room_fixtures WHERE id = ?', id);
}
