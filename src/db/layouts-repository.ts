import { toAccentName, type AccentName } from '@/domain/colors';
import { toPieceType, type PieceType } from '@/domain/piece-types';
import { toFootprintShape, type FootprintShape } from '@/domain/planner';

import { createItem } from './items-repository';
import type { Db } from './migrations';

/** A furniture arrangement for one room; a room can have several to compare. */
export type Layout = {
  id: number;
  roomId: number;
  name: string;
};

export type LayoutSummary = Layout & { pieceCount: number };

/** A piece placed in a layout. Positions are the piece's centre; see `src/domain/planner.ts`. */
export type LayoutPiece = {
  id: number;
  layoutId: number;
  /** The furniture item this piece stands for, or null for an ad-hoc piece. */
  itemId: number | null;
  label: string;
  widthMm: number;
  depthMm: number;
  /** Used for shading taller pieces darker; null when unknown. Linked pieces follow their item. */
  heightMm: number | null;
  xMm: number;
  yMm: number;
  rotationDeg: number;
  /** The piece's accent colour, or null for the planner's default colour. */
  color: AccentName | null;
  /**
   * May overlap other pieces without a warning: slides under them, or sits on top when
   * `onTop` is set. Linked pieces follow their item.
   */
  canOverlap: boolean;
  /** Sits on other pieces (a lamp on a table): drawn over them. Linked pieces follow their item. */
  onTop: boolean;
  /** A rug or mat, drawn under every other piece. Linked pieces follow their item. */
  floorCovering: boolean;
  /** How it's drawn; null to guess from the label. Linked pieces follow their item. */
  pieceType: PieceType | null;
  /** Manual stacking order from moving pieces to the front or back; see `drawOrder`. */
  stackOrder: number;
  /** Rectangle, round or L; linked pieces follow their item. */
  shape: FootprintShape;
  /** Size of an L shape's extra part (e.g. a chaise); null for the default. */
  extraWidthMm: number | null;
  extraDepthMm: number | null;
};

/** A new piece; a plain rectangle with no colour that can't overlap, unless given. */
export type PieceInput = Omit<
  LayoutPiece,
  | 'id'
  | 'layoutId'
  | 'color'
  | 'canOverlap'
  | 'floorCovering'
  | 'onTop'
  | 'pieceType'
  | 'stackOrder'
  | 'shape'
  | 'extraWidthMm'
  | 'extraDepthMm'
  | 'heightMm'
> &
  Partial<
    Pick<
      LayoutPiece,
      | 'color'
      | 'canOverlap'
      | 'floorCovering'
      | 'onTop'
      | 'pieceType'
      | 'stackOrder'
      | 'shape'
      | 'extraWidthMm'
      | 'extraDepthMm'
      | 'heightMm'
    >
  >;

type LayoutRow = { id: number; room_id: number; name: string };

type PieceRow = {
  id: number;
  layout_id: number;
  item_id: number | null;
  label: string;
  width_mm: number;
  depth_mm: number;
  height_mm: number | null;
  x_mm: number;
  y_mm: number;
  rotation_deg: number;
  color: string | null;
  can_overlap: number;
  floor_covering: number;
  on_top: number;
  stack_order: number;
  piece_type: string | null;
  shape: string;
  extra_width_mm: number | null;
  extra_depth_mm: number | null;
};

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

function toLayout(row: LayoutRow): Layout {
  return { id: row.id, roomId: row.room_id, name: row.name };
}

function toPiece(row: PieceRow): LayoutPiece {
  return {
    id: row.id,
    layoutId: row.layout_id,
    itemId: row.item_id,
    label: row.label,
    widthMm: row.width_mm,
    depthMm: row.depth_mm,
    heightMm: row.height_mm,
    xMm: row.x_mm,
    yMm: row.y_mm,
    rotationDeg: row.rotation_deg,
    color: row.color === null ? null : toAccentName(row.color),
    canOverlap: row.can_overlap === 1,
    floorCovering: row.floor_covering === 1,
    onTop: row.on_top === 1,
    stackOrder: row.stack_order,
    pieceType: toPieceType(row.piece_type),
    shape: toFootprintShape(row.shape),
    extraWidthMm: row.extra_width_mm,
    extraDepthMm: row.extra_depth_mm,
  };
}

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (trimmed === '') throw new Error('Layout name cannot be empty');
  return trimmed;
}

function toPieceParams(input: PieceInput) {
  const label = input.label.trim();
  if (label === '') throw new Error('Piece name cannot be empty');
  for (const mm of [
    input.widthMm,
    input.depthMm,
    input.extraWidthMm ?? 1,
    input.extraDepthMm ?? 1,
    input.heightMm ?? 1,
  ]) {
    if (!Number.isInteger(mm) || mm <= 0) {
      throw new Error('Piece size must be whole, positive millimetres');
    }
  }
  if (!Number.isInteger(input.xMm) || !Number.isInteger(input.yMm)) {
    throw new Error('Piece position must be whole millimetres');
  }
  if (!Number.isFinite(input.rotationDeg)) throw new Error('Piece rotation must be a number');
  if (!Number.isInteger(input.stackOrder ?? 0)) throw new Error('Stack order must be whole');
  return [
    input.itemId,
    label,
    input.widthMm,
    input.depthMm,
    input.xMm,
    input.yMm,
    input.rotationDeg,
    input.color ?? null,
    input.canOverlap ? 1 : 0,
    input.shape ?? 'rect',
    input.extraWidthMm ?? null,
    input.extraDepthMm ?? null,
    input.heightMm ?? null,
    input.floorCovering ? 1 : 0,
    input.stackOrder ?? 0,
    input.pieceType ?? null,
    input.onTop ? 1 : 0,
  ] as const;
}

async function touchLayout(db: Db, layoutId: number): Promise<void> {
  await db.runAsync(`UPDATE layouts SET updated_at = ${NOW} WHERE id = ?`, layoutId);
}

export async function listLayouts(db: Db, roomId: number): Promise<LayoutSummary[]> {
  const rows = await db.getAllAsync<LayoutRow & { piece_count: number }>(
    `SELECT l.id, l.room_id, l.name,
            (SELECT COUNT(*) FROM layout_items p WHERE p.layout_id = l.id) AS piece_count
       FROM layouts l
      WHERE l.room_id = ?
      ORDER BY l.name COLLATE NOCASE, l.id`,
    roomId,
  );
  return rows.map((row) => ({ ...toLayout(row), pieceCount: row.piece_count }));
}

export async function getLayout(db: Db, id: number): Promise<Layout | null> {
  const row = await db.getFirstAsync<LayoutRow>(
    'SELECT id, room_id, name FROM layouts WHERE id = ?',
    id,
  );
  return row ? toLayout(row) : null;
}

export async function createLayout(db: Db, roomId: number, name: string): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO layouts (room_id, name) VALUES (?, ?)',
    roomId,
    cleanName(name),
  );
  return result.lastInsertRowId;
}

export async function renameLayout(db: Db, id: number, name: string): Promise<void> {
  await db.runAsync(
    `UPDATE layouts SET name = ?, updated_at = ${NOW} WHERE id = ?`,
    cleanName(name),
    id,
  );
}

/** Copies the layout and all its pieces as "<name> copy"; returns the new layout's id. */
export async function duplicateLayout(db: Db, id: number): Promise<number> {
  const layout = await getLayout(db, id);
  if (!layout) throw new Error('Layout not found');
  let newId = 0;
  await db.withTransactionAsync(async () => {
    newId = await createLayout(db, layout.roomId, `${layout.name} copy`);
    await db.runAsync(
      `INSERT INTO layout_items
              (layout_id, item_id, label, width_mm, depth_mm, x_mm, y_mm, rotation_deg, color,
               can_overlap, shape, extra_width_mm, extra_depth_mm, height_mm, floor_covering,
               stack_order, piece_type, on_top)
       SELECT ?, item_id, label, width_mm, depth_mm, x_mm, y_mm, rotation_deg, color,
              can_overlap, shape, extra_width_mm, extra_depth_mm, height_mm, floor_covering,
              stack_order, piece_type, on_top
         FROM layout_items
        WHERE layout_id = ?
        ORDER BY id`,
      newId,
      id,
    );
  });
  return newId;
}

export async function deleteLayout(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM layouts WHERE id = ?', id);
}

/** Pieces in drawing order: later pieces are drawn on top. */
export async function listPieces(db: Db, layoutId: number): Promise<LayoutPiece[]> {
  const rows = await db.getAllAsync<PieceRow>(
    `SELECT id, layout_id, item_id, label, width_mm, depth_mm, x_mm, y_mm, rotation_deg, color,
            can_overlap, shape, extra_width_mm, extra_depth_mm, height_mm, floor_covering,
            stack_order, piece_type, on_top
       FROM layout_items
      WHERE layout_id = ?
      ORDER BY id`,
    layoutId,
  );
  return rows.map(toPiece);
}

export async function addPiece(db: Db, layoutId: number, input: PieceInput): Promise<number> {
  const result = await db.runAsync(
    `INSERT INTO layout_items
            (item_id, label, width_mm, depth_mm, x_mm, y_mm, rotation_deg, color, can_overlap,
             shape, extra_width_mm, extra_depth_mm, height_mm, floor_covering, stack_order,
             piece_type, on_top, layout_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ...toPieceParams(input),
    layoutId,
  );
  await touchLayout(db, layoutId);
  return result.lastInsertRowId;
}

export async function updatePiece(db: Db, piece: LayoutPiece): Promise<void> {
  await db.runAsync(
    `UPDATE layout_items
        SET item_id = ?, label = ?, width_mm = ?, depth_mm = ?, x_mm = ?, y_mm = ?,
            rotation_deg = ?, color = ?, can_overlap = ?, shape = ?, extra_width_mm = ?,
            extra_depth_mm = ?, height_mm = ?, floor_covering = ?, stack_order = ?,
            piece_type = ?, on_top = ?
      WHERE id = ?`,
    ...toPieceParams(piece),
    piece.id,
  );
  await touchLayout(db, piece.layoutId);
}

/** Saves new stacking orders (piece id to order, e.g. from `restack`) for a layout's pieces. */
export async function setStackOrders(
  db: Db,
  layoutId: number,
  orders: ReadonlyMap<number, number>,
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [id, order] of orders) {
      await db.runAsync(
        'UPDATE layout_items SET stack_order = ? WHERE id = ? AND layout_id = ?',
        order,
        id,
        layoutId,
      );
    }
    await touchLayout(db, layoutId);
  });
}

export async function deletePiece(db: Db, piece: LayoutPiece): Promise<void> {
  await db.runAsync('DELETE FROM layout_items WHERE id = ?', piece.id);
  await touchLayout(db, piece.layoutId);
}

export type LayoutWithPieces = Layout & { pieces: LayoutPiece[] };

/** Every layout with its pieces, e.g. for drawing thumbnails. Two queries, grouped here. */
export async function listAllLayoutsWithPieces(db: Db): Promise<LayoutWithPieces[]> {
  const [layouts, pieces] = await Promise.all([
    db.getAllAsync<LayoutRow>(
      'SELECT id, room_id, name FROM layouts ORDER BY name COLLATE NOCASE, id',
    ),
    db.getAllAsync<PieceRow>(
      `SELECT id, layout_id, item_id, label, width_mm, depth_mm, x_mm, y_mm, rotation_deg, color,
            can_overlap, shape, extra_width_mm, extra_depth_mm, height_mm, floor_covering,
            stack_order, piece_type, on_top
         FROM layout_items
        ORDER BY id`,
    ),
  ]);
  const byLayout = new Map<number, LayoutPiece[]>();
  for (const piece of pieces.map(toPiece)) {
    byLayout.set(piece.layoutId, [...(byLayout.get(piece.layoutId) ?? []), piece]);
  }
  return layouts.map((row) => ({ ...toLayout(row), pieces: byLayout.get(row.id) ?? [] }));
}

/** A layout that a furniture item is placed in. */
export type Placement = {
  layoutId: number;
  layoutName: string;
  roomId: number;
  roomName: string;
};

export async function listItemPlacements(db: Db, itemId: number): Promise<Placement[]> {
  const rows = await db.getAllAsync<{
    layout_id: number;
    layout_name: string;
    room_id: number;
    room_name: string;
  }>(
    `SELECT DISTINCT l.id AS layout_id, l.name AS layout_name, r.id AS room_id,
            r.name AS room_name
       FROM layout_items p
       JOIN layouts l ON l.id = p.layout_id
       JOIN rooms r ON r.id = l.room_id
      WHERE p.item_id = ?
      ORDER BY r.name COLLATE NOCASE, l.name COLLATE NOCASE, l.id`,
    itemId,
  );
  return rows.map((row) => ({
    layoutId: row.layout_id,
    layoutName: row.layout_name,
    roomId: row.room_id,
    roomName: row.room_name,
  }));
}

/**
 * Turns a one-off piece into furniture: creates an item with its name and footprint in
 * `roomId`, and links the piece to it. Returns the new item's id.
 */
export async function savePieceAsItem(db: Db, piece: LayoutPiece, roomId: number): Promise<number> {
  let itemId = 0;
  await db.withTransactionAsync(async () => {
    itemId = await createItem(db, {
      roomId,
      name: piece.label,
      locationDetail: '',
      notes: '',
      tags: [],
      widthMm: piece.widthMm,
      depthMm: piece.depthMm,
      heightMm: piece.heightMm,
      canOverlap: piece.canOverlap,
      floorCovering: piece.floorCovering,
      onTop: piece.onTop,
      pieceType: piece.pieceType,
      shape: piece.shape,
      extraWidthMm: piece.extraWidthMm,
      extraDepthMm: piece.extraDepthMm,
    });
    await db.runAsync('UPDATE layout_items SET item_id = ? WHERE id = ?', itemId, piece.id);
    await touchLayout(db, piece.layoutId);
  });
  return itemId;
}
