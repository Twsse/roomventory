import { toAccentName, type AccentName } from '@/domain/colors';
import { toPieceType, type PieceType } from '@/domain/piece-types';
import { toFootprintShape, type FootprintShape } from '@/domain/planner';
import { parseTags, serializeTags } from '@/domain/tags';

import type { Db } from './migrations';

export type Item = {
  id: number;
  roomId: number | null;
  roomName: string | null;
  /** The room's colour, or null without a room. */
  roomColor: AccentName | null;
  category: string;
  name: string;
  locationDetail: string;
  notes: string;
  tags: string[];
  widthMm: number | null;
  depthMm: number | null;
  heightMm: number | null;
  /** May overlap other pieces in layouts without a warning (a rug, a chair under a table). */
  canOverlap: boolean;
  /** A rug or mat: drawn under every other piece in layouts. */
  floorCovering: boolean;
  /** Sits on other pieces in layouts (a lamp on a table): drawn over them. */
  onTop: boolean;
  /** How it's drawn in layouts; null to guess from the name. */
  pieceType: PieceType | null;
  /** Outline in the planner; see `FootprintShape`. */
  shape: FootprintShape;
  /** Size of an L shape's extra part (e.g. a chaise); null for the default. */
  extraWidthMm: number | null;
  extraDepthMm: number | null;
  /** The first photo's stored value, or null without photos. */
  photoUri: string | null;
};

/** Everything the user can edit on an item. */
export type ItemInput = {
  roomId: number | null;
  name: string;
  locationDetail: string;
  notes: string;
  tags: string[];
  widthMm: number | null;
  depthMm: number | null;
  heightMm: number | null;
  canOverlap: boolean;
  floorCovering: boolean;
  /** Defaults to false. */
  onTop?: boolean;
  pieceType: PieceType | null;
  shape: FootprintShape;
  extraWidthMm: number | null;
  extraDepthMm: number | null;
};

type ItemRow = {
  id: number;
  room_id: number | null;
  room_name: string | null;
  room_color: string | null;
  category: string;
  name: string;
  location_detail: string;
  notes: string;
  tags: string;
  width_mm: number | null;
  depth_mm: number | null;
  height_mm: number | null;
  can_overlap: number;
  floor_covering: number;
  on_top: number;
  piece_type: string | null;
  shape: string;
  extra_width_mm: number | null;
  extra_depth_mm: number | null;
  photo_uri: string | null;
};

const SELECT_ITEMS = `
  SELECT i.id, i.room_id, r.name AS room_name, r.color AS room_color, i.category, i.name, i.location_detail,
         i.notes, i.tags, i.width_mm, i.depth_mm, i.height_mm, i.can_overlap, i.shape, i.extra_width_mm, i.extra_depth_mm,
         i.floor_covering, i.piece_type, i.on_top,
         (SELECT p.uri FROM item_photos p WHERE p.item_id = i.id
           ORDER BY p.sort_order, p.id LIMIT 1) AS photo_uri
    FROM items i
    LEFT JOIN rooms r ON r.id = i.room_id`;

function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    roomId: row.room_id,
    roomName: row.room_name,
    roomColor: row.room_color === null ? null : toAccentName(row.room_color),
    category: row.category,
    name: row.name,
    locationDetail: row.location_detail,
    notes: row.notes,
    tags: parseTags(row.tags),
    widthMm: row.width_mm,
    depthMm: row.depth_mm,
    heightMm: row.height_mm,
    canOverlap: row.can_overlap === 1,
    floorCovering: row.floor_covering === 1,
    onTop: row.on_top === 1,
    pieceType: toPieceType(row.piece_type),
    shape: toFootprintShape(row.shape),
    extraWidthMm: row.extra_width_mm,
    extraDepthMm: row.extra_depth_mm,
    photoUri: row.photo_uri,
  };
}

function toParams(input: ItemInput) {
  const name = input.name.trim();
  if (name === '') throw new Error('Item name cannot be empty');
  for (const mm of [
    input.widthMm,
    input.depthMm,
    input.heightMm,
    input.extraWidthMm,
    input.extraDepthMm,
  ]) {
    if (mm !== null && (!Number.isInteger(mm) || mm < 0)) {
      throw new Error('Measurements must be whole, non-negative millimetres');
    }
  }
  return [
    input.roomId,
    name,
    input.locationDetail.trim(),
    input.notes.trim(),
    serializeTags(input.tags),
    input.widthMm,
    input.depthMm,
    input.heightMm,
    input.canOverlap ? 1 : 0,
    input.shape,
    input.extraWidthMm,
    input.extraDepthMm,
    input.floorCovering ? 1 : 0,
    input.pieceType,
    input.onTop ? 1 : 0,
  ] as const;
}

export async function listItems(db: Db, filter: { roomId?: number } = {}): Promise<Item[]> {
  const order = 'ORDER BY i.name COLLATE NOCASE, i.id';
  const rows =
    filter.roomId === undefined
      ? await db.getAllAsync<ItemRow>(`${SELECT_ITEMS} ${order}`)
      : await db.getAllAsync<ItemRow>(
          `${SELECT_ITEMS} WHERE i.room_id = ? ${order}`,
          filter.roomId,
        );
  return rows.map(toItem);
}

export async function getItem(db: Db, id: number): Promise<Item | null> {
  const row = await db.getFirstAsync<ItemRow>(`${SELECT_ITEMS} WHERE i.id = ?`, id);
  return row ? toItem(row) : null;
}

export async function createItem(db: Db, input: ItemInput): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO items
            (room_id, name, location_detail, notes, tags, width_mm, depth_mm, height_mm,
             can_overlap, shape, extra_width_mm, extra_depth_mm, floor_covering, piece_type, on_top)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...toParams(input),
  );
  return result.lastInsertRowId;
}

/**
 * Saves the item and copies its name, footprint, height, shape and overlap setting to the
 * pieces placed from it, so layouts follow the furniture. An unknown width or depth leaves
 * the pieces' size alone; an unknown height clears theirs.
 */
export async function updateItem(db: Db, id: number, input: ItemInput): Promise<void> {
  const params = toParams(input);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE items
          SET room_id = ?, name = ?, location_detail = ?, notes = ?, tags = ?,
              width_mm = ?, depth_mm = ?, height_mm = ?, can_overlap = ?, shape = ?, extra_width_mm = ?, extra_depth_mm = ?,
              floor_covering = ?, piece_type = ?, on_top = ?,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ?`,
      ...params,
      id,
    );
    await db.runAsync(
      `UPDATE layout_items
          SET label = ?, can_overlap = ?, floor_covering = ?, piece_type = ?, on_top = ?, shape = ?, extra_width_mm = ?, extra_depth_mm = ?,
              height_mm = NULLIF(?, 0),
              width_mm = COALESCE(NULLIF(?, 0), width_mm),
              depth_mm = COALESCE(NULLIF(?, 0), depth_mm)
        WHERE item_id = ?`,
      params[1],
      params[8],
      params[12],
      params[13],
      params[14],
      input.shape,
      input.extraWidthMm,
      input.extraDepthMm,
      input.heightMm,
      input.widthMm,
      input.depthMm,
      id,
    );
  });
}

/** The furniture settings that can be changed from a piece in the planner. */
export type PlanOptions = {
  canOverlap: boolean;
  floorCovering: boolean;
  /** Defaults to false. */
  onTop?: boolean;
  pieceType: PieceType | null;
  shape: FootprintShape;
  extraWidthMm: number | null;
  extraDepthMm: number | null;
};

/**
 * Changes only the item's overlap settings, type and shape, for it and every piece placed from it.
 */
export async function setItemPlanOptions(db: Db, id: number, options: PlanOptions): Promise<void> {
  const params = [
    options.canOverlap ? 1 : 0,
    options.shape,
    options.extraWidthMm,
    options.extraDepthMm,
    options.floorCovering ? 1 : 0,
    options.pieceType,
    options.onTop ? 1 : 0,
  ] as const;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE items SET can_overlap = ?, shape = ?, extra_width_mm = ?, extra_depth_mm = ?,
              floor_covering = ?, piece_type = ?, on_top = ?,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ?`,
      ...params,
      id,
    );
    await db.runAsync(
      `UPDATE layout_items
          SET can_overlap = ?, shape = ?, extra_width_mm = ?, extra_depth_mm = ?, floor_covering = ?,
              piece_type = ?, on_top = ?
        WHERE item_id = ?`,
      ...params,
      id,
    );
  });
}

/** Deletes the item. Pieces placed from it stay in their layouts as one-off pieces. */
export async function deleteItem(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM items WHERE id = ?', id);
}
