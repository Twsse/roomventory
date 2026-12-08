/**
 * Geometry for the 2D room planner, all in millimetres.
 *
 * Room coordinates start at the room's top-left corner: x runs left to right along the
 * room's width, y top to bottom along its length. A piece is positioned by its centre and
 * rotated clockwise around it; at 0° its width runs along x and its depth along y, with
 * its front edge facing down.
 */

import { MM_PER_INCH, type UnitSystem } from './units';

export type RoomSize = { widthMm: number; lengthMm: number };

export type Point = { x: number; y: number };

export type PieceGeometry = {
  xMm: number;
  yMm: number;
  widthMm: number;
  depthMm: number;
  rotationDeg: number;
};

export type Bounds = { left: number; top: number; right: number; bottom: number };

/** Any angle as 0 ≤ deg < 360, rounded to 0.1° so repeated turns don't drift. */
export function normalizeRotation(deg: number): number {
  const rounded = Math.round(deg * 10) / 10;
  return ((rounded % 360) + 360) % 360;
}

/** Half the size of the axis-aligned box around the rotated piece. */
function halfExtents(piece: PieceGeometry): { hw: number; hh: number } {
  const rad = (piece.rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    hw: (cos * piece.widthMm + sin * piece.depthMm) / 2,
    hh: (sin * piece.widthMm + cos * piece.depthMm) / 2,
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
  return Math.abs(localX) <= piece.widthMm / 2 && Math.abs(localY) <= piece.depthMm / 2;
}

/** The topmost piece under `point` (later pieces are drawn on top), or null. */
/**
 * Pieces in drawing order: those that can overlap others (rugs, chairs under a table) go
 * first, so they sit underneath; otherwise the order is kept. Hit testing uses the same
 * order, so a tap on a sofa standing on a rug picks the sofa.
 */
export function drawOrder<T extends { canOverlap: boolean }>(pieces: readonly T[]): T[] {
  return [...pieces.filter((p) => p.canOverlap), ...pieces.filter((p) => !p.canOverlap)];
}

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

/** Grid spacing: 10 cm with a bold line every metre, or 6″ with a bold line every foot. */
export function gridFor(units: UnitSystem): { stepMm: number; majorEvery: number } {
  return units === 'metric'
    ? { stepMm: 100, majorEvery: 10 }
    : { stepMm: MM_PER_INCH * 6, majorEvery: 2 };
}
