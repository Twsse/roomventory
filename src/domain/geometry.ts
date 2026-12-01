/**
 * Collision and clearance checks for the room planner, all in millimetres. Pieces are
 * rotated rectangles (see `planner.ts` for the coordinate system).
 */

import { pieceBounds, type PieceGeometry, type Point, type RoomSize } from './planner';

/** Overlaps and overhangs smaller than this are rounding, not a problem. */
const TOLERANCE_MM = 1;

/** The piece's four corners, clockwise from its back-left at 0°. */
export function corners(piece: PieceGeometry): Point[] {
  const rad = (piece.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = piece.widthMm / 2;
  const hd = piece.depthMm / 2;
  return [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([x, y]) => ({
    x: piece.xMm + x * cos - y * sin,
    y: piece.yMm + x * sin + y * cos,
  }));
}

/** Edge normals of a rectangle; two are enough since opposite edges are parallel. */
function axes(points: Point[]): Point[] {
  return [0, 1].map((i) => {
    const a = points[i];
    const b = points[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  });
}

function project(points: Point[], axis: Point): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = p.x * axis.x + p.y * axis.y;
    min = Math.min(min, d);
    max = Math.max(max, d);
  }
  return { min, max };
}

/**
 * Whether two pieces overlap by more than the tolerance (separating axis test). Pieces
 * that only touch don't overlap.
 */
export function overlaps(a: PieceGeometry, b: PieceGeometry): boolean {
  const pa = corners(a);
  const pb = corners(b);
  for (const axis of [...axes(pa), ...axes(pb)]) {
    const ra = project(pa, axis);
    const rb = project(pb, axis);
    if (Math.min(ra.max, rb.max) - Math.max(ra.min, rb.min) <= TOLERANCE_MM) return false;
  }
  return true;
}

function pointToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq;
  const clamped = Math.min(Math.max(t, 0), 1);
  return Math.hypot(p.x - (a.x + clamped * dx), p.y - (a.y + clamped * dy));
}

/** Shortest distance between two pieces; 0 when they touch or overlap. */
export function gapBetween(a: PieceGeometry, b: PieceGeometry): number {
  if (overlaps(a, b)) return 0;
  const pa = corners(a);
  const pb = corners(b);
  let best = Infinity;
  for (const [points, other] of [
    [pa, pb],
    [pb, pa],
  ]) {
    for (const p of points) {
      for (let i = 0; i < 4; i++) {
        best = Math.min(best, pointToSegment(p, other[i], other[(i + 1) % 4]));
      }
    }
  }
  return best;
}

/** Whether any part of the piece sticks out of the room by more than the tolerance. */
export function outsideRoom(piece: PieceGeometry, room: RoomSize): boolean {
  const b = pieceBounds(piece);
  return (
    b.left < -TOLERANCE_MM ||
    b.top < -TOLERANCE_MM ||
    b.right > room.widthMm + TOLERANCE_MM ||
    b.bottom > room.lengthMm + TOLERANCE_MM
  );
}

/** Whether a footprint fits in the room at all, either way round. */
export function fitsInRoom(footprint: { widthMm: number; depthMm: number }, room: RoomSize) {
  const { widthMm: w, depthMm: d } = footprint;
  return (w <= room.widthMm && d <= room.lengthMm) || (d <= room.widthMm && w <= room.lengthMm);
}

export type PlanWarning =
  { kind: 'overlap'; pieceIds: [number, number] } | { kind: 'outside'; pieceIds: [number] };

/** Errors are drawn red; warnings (amber) are for pieces blocking doors and windows. */
export type Severity = 'error' | 'warning';

export function severity(warning: PlanWarning): Severity {
  return warning.kind === 'overlap' || warning.kind === 'outside' ? 'error' : 'warning';
}

/** Everything wrong with a layout: pieces outside the room, and overlapping pieces. */
export function layoutWarnings<T extends PieceGeometry & { id: number }>(
  pieces: readonly T[],
  room: RoomSize,
): PlanWarning[] {
  const warnings: PlanWarning[] = [];
  for (let i = 0; i < pieces.length; i++) {
    const a = pieces[i];
    if (outsideRoom(a, room)) warnings.push({ kind: 'outside', pieceIds: [a.id] });
    for (let j = i + 1; j < pieces.length; j++) {
      if (overlaps(a, pieces[j]))
        warnings.push({ kind: 'overlap', pieceIds: [a.id, pieces[j].id] });
    }
  }
  return warnings;
}

/** The worst severity per piece id, for colouring pieces on the canvas. */
export function severityByPiece(warnings: readonly PlanWarning[]): Map<number, Severity> {
  const result = new Map<number, Severity>();
  for (const warning of warnings) {
    const level = severity(warning);
    for (const id of warning.pieceIds) {
      if (result.get(id) !== 'error') result.set(id, level);
    }
  }
  return result;
}
