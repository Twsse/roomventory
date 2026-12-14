/**
 * Geometry for the 2D room planner, all in millimetres.
 *
 * Room coordinates start at the room's top-left corner: x runs left to right along the
 * room's width, y top to bottom along its length. A piece is positioned by its centre and
 * rotated clockwise around it; at 0° its width runs along x and its depth along y, with
 * its front edge facing down.
 */

import { DEFAULT_SHADE_HEIGHT_MM } from './shading';
import { MM_PER_INCH, type UnitSystem } from './units';

export type RoomSize = { widthMm: number; lengthMm: number };

export type Point = { x: number; y: number };

/**
 * A piece's outline. Round pieces are ellipses in their width × depth box (circles when
 * width equals depth). L-shaped pieces are a width × depth body with an extra part
 * (`extraWidthMm` × `extraDepthMm`) sticking out from the front edge at the left or right
 * end, like the chaise of a corner sofa.
 */
export type FootprintShape = 'rect' | 'round' | 'l-left' | 'l-right';

export const FOOTPRINT_SHAPES: readonly FootprintShape[] = ['rect', 'round', 'l-left', 'l-right'];

export function toFootprintShape(value: string): FootprintShape {
  return (FOOTPRINT_SHAPES as readonly string[]).includes(value)
    ? (value as FootprintShape)
    : 'rect';
}

export type PieceGeometry = {
  xMm: number;
  yMm: number;
  widthMm: number;
  depthMm: number;
  rotationDeg: number;
  /** Defaults to 'rect'. */
  shape?: FootprintShape;
  /** Size of an L-shaped piece's extra part; null for the default (see `lExtra`). */
  extraWidthMm?: number | null;
  extraDepthMm?: number | null;
};

/** What decides a piece's outline, without its position. Furniture items have these too. */
export type Footprint = Pick<
  PieceGeometry,
  'widthMm' | 'depthMm' | 'shape' | 'extraWidthMm' | 'extraDepthMm'
>;

export type Bounds = { left: number; top: number; right: number; bottom: number };

/** Any angle as 0 ≤ deg < 360, rounded to 0.1° so repeated turns don't drift. */
export function normalizeRotation(deg: number): number {
  const rounded = Math.round(deg * 10) / 10;
  return ((rounded % 360) + 360) % 360;
}

export function isLShaped(piece: { shape?: FootprintShape }): boolean {
  return piece.shape === 'l-left' || piece.shape === 'l-right';
}

/**
 * The size of an L-shaped piece's extra part: its own setting, or 60% of the body's depth
 * each way. It is never wider than the body.
 */
export function lExtra(piece: Footprint): { widthMm: number; depthMm: number } {
  const fallback = Math.max(Math.round(piece.depthMm * 0.6), 1);
  return {
    widthMm: Math.min(Math.max(piece.extraWidthMm ?? fallback, 1), piece.widthMm),
    depthMm: Math.max(piece.extraDepthMm ?? fallback, 1),
  };
}

/** The box the whole piece fills before rotation: the body, plus an L's extra part. */
export function footprintBox(piece: Footprint): { widthMm: number; depthMm: number } {
  return {
    widthMm: piece.widthMm,
    depthMm: piece.depthMm + (isLShaped(piece) ? lExtra(piece).depthMm : 0),
  };
}

const ROUND_SEGMENTS = 48;

/**
 * The piece's outline as convex polygons around its centre, before rotation: one for a
 * rectangle or a round piece (a many-sided polygon), two (back arm and leg) for an L.
 * Collision checks run on these.
 */
export function localParts(piece: PieceGeometry): Point[][] {
  const full = footprintBox(piece);
  const hw = full.widthMm / 2;
  const hd = full.depthMm / 2;
  const box = (left: number, top: number, right: number, bottom: number): Point[] => [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
  ];
  const shape = piece.shape ?? 'rect';
  if (shape === 'round') {
    return [
      Array.from({ length: ROUND_SEGMENTS }, (_, i) => {
        const angle = (i / ROUND_SEGMENTS) * 2 * Math.PI;
        return { x: hw * Math.cos(angle), y: hd * Math.sin(angle) };
      }),
    ];
  }
  if (isLShaped(piece)) {
    const extra = lExtra(piece);
    const front = -hd + piece.depthMm;
    const body = box(-hw, -hd, hw, front);
    const part =
      shape === 'l-left'
        ? box(-hw, front, -hw + extra.widthMm, hd)
        : box(hw - extra.widthMm, front, hw, hd);
    return [body, part];
  }
  return [box(-hw, -hd, hw, hd)];
}

/**
 * An L-shaped piece's outline around its centre before rotation, and its front: the body's
 * front edge beside the extra part, and the extra part's inner side.
 */
export function lOutline(piece: PieceGeometry): { outline: Point[]; front: Point[] } {
  const full = footprintBox(piece);
  const hw = full.widthMm / 2;
  const hd = full.depthMm / 2;
  const extra = lExtra(piece);
  const bodyFront = -hd + piece.depthMm;
  // Drawn with the extra part on the left, then mirrored for one on the right.
  const flip = piece.shape === 'l-right' ? -1 : 1;
  const at = (x: number, y: number): Point => ({ x: x * flip, y });
  const inner = -hw + extra.widthMm;
  return {
    outline: [
      at(-hw, -hd),
      at(hw, -hd),
      at(hw, bodyFront),
      at(inner, bodyFront),
      at(inner, hd),
      at(-hw, hd),
    ],
    front: [at(hw, bodyFront), at(inner, bodyFront), at(inner, hd)],
  };
}

/** Where an L-shaped piece's body centre is, relative to the piece's centre before rotation. */
export function bodyOffset(piece: PieceGeometry): number {
  return isLShaped(piece) ? -lExtra(piece).depthMm / 2 : 0;
}

/** Half the size of the axis-aligned box around the rotated piece. */
function halfExtents(piece: PieceGeometry): { hw: number; hh: number } {
  const rad = (piece.rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const { widthMm, depthMm } = footprintBox(piece);
  if (piece.shape === 'round') {
    // The box around a rotated ellipse.
    const a = widthMm / 2;
    const b = depthMm / 2;
    return { hw: Math.hypot(a * cos, b * sin), hh: Math.hypot(a * sin, b * cos) };
  }
  // An L touches all four sides of its box, so it has the same bounds as a rectangle.
  return {
    hw: (cos * widthMm + sin * depthMm) / 2,
    hh: (sin * widthMm + cos * depthMm) / 2,
  };
}

/** The axis-aligned box around the rotated piece. */
export function pieceBounds(piece: PieceGeometry): Bounds {
  const { hw, hh } = halfExtents(piece);
  return {
    left: piece.xMm - hw,
    top: piece.yMm - hh,
    right: piece.xMm + hw,
    bottom: piece.yMm + hh,
  };
}

/** The centre that puts the piece's bounding box at `left`/`top`, in whole millimetres. */
export function centreForEdges(piece: PieceGeometry, left: number, top: number): Point {
  const { hw, hh } = halfExtents(piece);
  return { x: Math.round(left + hw), y: Math.round(top + hh) };
}

/**
 * Moves the piece so its bounding box's left and top edges sit on the grid; at right
 * angles that lines its sides up with the grid and the walls.
 */
export function snapToGrid(piece: PieceGeometry, stepMm: number): Point {
  const bounds = pieceBounds(piece);
  return centreForEdges(
    piece,
    Math.round(bounds.left / stepMm) * stepMm,
    Math.round(bounds.top / stepMm) * stepMm,
  );
}

/**
 * Snaps the piece in `stepMm` steps counted from the walls nearest to it: its gap to the
 * left or right wall (whichever is closer) and to the top or bottom wall become whole
 * steps. So a piece in any corner moves in even steps away from its own walls, whatever
 * the room's size.
 */
export function snapFromWalls(piece: PieceGeometry, stepMm: number, room: RoomSize): Point {
  const b = pieceBounds(piece);
  const w = b.right - b.left;
  const h = b.bottom - b.top;
  const steps = (mm: number) => Math.round(mm / stepMm) * stepMm;
  const left =
    b.left <= room.widthMm - b.right
      ? steps(b.left)
      : room.widthMm - steps(room.widthMm - b.right) - w;
  const top =
    b.top <= room.lengthMm - b.bottom
      ? steps(b.top)
      : room.lengthMm - steps(room.lengthMm - b.bottom) - h;
  return centreForEdges(piece, left, top);
}

/** Which walls a piece's position is measured from in the editors. */
export type MeasureFrom = { x: 'left' | 'right'; y: 'top' | 'bottom' };

export const DEFAULT_MEASURE_FROM: MeasureFrom = { x: 'left', y: 'top' };

/** The piece's distance from the chosen side wall and end wall, in whole millimetres. */
export function distancesFrom(
  piece: PieceGeometry,
  room: RoomSize,
  from: MeasureFrom,
): { x: number; y: number } {
  const b = pieceBounds(piece);
  return {
    x: Math.round(from.x === 'left' ? b.left : room.widthMm - b.right),
    y: Math.round(from.y === 'top' ? b.top : room.lengthMm - b.bottom),
  };
}

/** The centre that puts the piece `x` and `y` millimetres from the chosen walls. */
export function centreAtDistances(
  piece: PieceGeometry,
  room: RoomSize,
  from: MeasureFrom,
  x: number,
  y: number,
): Point {
  const b = pieceBounds(piece);
  const w = b.right - b.left;
  const h = b.bottom - b.top;
  return centreForEdges(
    piece,
    from.x === 'left' ? x : room.widthMm - x - w,
    from.y === 'top' ? y : room.lengthMm - y - h,
  );
}

/** Keeps a piece's centre inside the room, so it can't be dragged out of sight. */
export function clampToRoom(point: Point, room: RoomSize): Point {
  return {
    x: Math.min(Math.max(Math.round(point.x), 0), room.widthMm),
    y: Math.min(Math.max(Math.round(point.y), 0), room.lengthMm),
  };
}

export function containsPoint(piece: PieceGeometry, point: Point): boolean {
  const rad = (-piece.rotationDeg * Math.PI) / 180;
  const dx = point.x - piece.xMm;
  const dy = point.y - piece.yMm;
  const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
  const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
  const full = footprintBox(piece);
  const hw = full.widthMm / 2;
  const hd = full.depthMm / 2;
  if (Math.abs(localX) > hw || Math.abs(localY) > hd) return false;
  if (piece.shape === 'round') return (localX / hw) ** 2 + (localY / hd) ** 2 <= 1;
  if (!isLShaped(piece) || localY <= -hd + piece.depthMm) return true;
  const extraWidth = lExtra(piece).widthMm;
  return piece.shape === 'l-left' ? localX <= -hw + extraWidth : localX >= hw - extraWidth;
}

/** What decides the order pieces are drawn in; see `drawOrder`. */
export type Stackable = {
  canOverlap: boolean;
  /** A rug or mat: always drawn under every other piece. */
  floorCovering?: boolean;
  /** Sits on other pieces (a lamp on a table): drawn over pieces that don't. */
  onTop?: boolean;
  /** Set by moving a piece to the front or back; 0 until then. Higher is drawn later. */
  stackOrder?: number;
  heightMm?: number | null;
};

/**
 * How a piece may overlap others, from bottom to top: not at all is the middle layer.
 * Each piece's own setting decides where it goes, so a lamp can be put on a table
 * without changing the table.
 */
export type Overlap = 'floor' | 'under' | 'none' | 'top';

const LAYERS: readonly Overlap[] = ['floor', 'under', 'none', 'top'];

export function overlapOf(piece: Stackable): Overlap {
  if (piece.floorCovering) return 'floor';
  if (!piece.canOverlap) return 'none';
  return piece.onTop ? 'top' : 'under';
}

/** The stored flags for an overlap choice. Every choice but 'none' may overlap freely. */
export function overlapFlags(
  overlap: Overlap,
): Required<Pick<Stackable, 'canOverlap' | 'floorCovering' | 'onTop'>> {
  return {
    canOverlap: overlap !== 'none',
    floorCovering: overlap === 'floor',
    onTop: overlap === 'top',
  };
}

/** The drawing layer of a piece: 0 for floor coverings up to 3 for pieces on top. */
export function layerOf(piece: Stackable): number {
  return LAYERS.indexOf(overlapOf(piece));
}

/**
 * Pieces in drawing order (later pieces are drawn on top):
 * 1. by layer: floor coverings (rugs), then pieces that slide under others (chairs), then
 *    ordinary pieces, then pieces that sit on top (a lamp on a table);
 * 2. then the manual stacking order, from moving pieces to the front or back;
 * 3. then lower pieces before taller ones. A piece without a height counts as ordinary
 *    furniture height. Pieces that are equal on all of these keep their order.
 * Hit testing uses the same order, so a tap on a sofa standing on a rug picks the sofa.
 */
export function drawOrder<T extends Stackable>(pieces: readonly T[]): T[] {
  const height = (p: T) => (p.heightMm && p.heightMm > 0 ? p.heightMm : DEFAULT_SHADE_HEIGHT_MM);
  // Array sort is stable, so equal pieces keep the order they were added in.
  return [...pieces].sort(
    (a, b) =>
      layerOf(a) - layerOf(b) || (a.stackOrder ?? 0) - (b.stackOrder ?? 0) || height(a) - height(b),
  );
}

/** The topmost piece under `point` (later pieces are drawn on top), or null. */
export function pieceAt<T extends PieceGeometry>(pieces: readonly T[], point: Point): T | null {
  for (let i = pieces.length - 1; i >= 0; i--) {
    if (containsPoint(pieces[i], point)) return pieces[i];
  }
  return null;
}

/** Pixels per millimetre that fit the whole room into the viewport, leaving `padding`. */
export function fitScale(
  room: RoomSize,
  viewport: { width: number; height: number },
  padding: number,
): number {
  const scale = Math.min(
    (viewport.width - padding * 2) / room.widthMm,
    (viewport.height - padding * 2) / room.lengthMm,
  );
  return Math.max(scale, 0);
}

/**
 * Grid spacing: 10 cm with a bold line every metre, or 6″ with a bold line every foot.
 * Pieces snap in finer steps than the lines: 5 cm, or 2″.
 */
export function gridFor(units: UnitSystem): {
  stepMm: number;
  majorEvery: number;
  snapMm: number;
} {
  return units === 'metric'
    ? { stepMm: 100, majorEvery: 10, snapMm: 50 }
    : { stepMm: MM_PER_INCH * 6, majorEvery: 2, snapMm: MM_PER_INCH * 2 };
}
