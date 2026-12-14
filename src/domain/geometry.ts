/**
 * Collision and clearance checks for the room planner, all in millimetres. Pieces are
 * rotated rectangles, ellipses or L shapes (see `planner.ts` for the coordinate system).
 */

import type { Fixture } from './fixtures';
import { keepClearZones, openingFrame, WALL_THICKNESS_MM, type Opening } from './openings';
import { localParts, pieceBounds, type PieceGeometry, type Point, type RoomSize } from './planner';

/** Overlaps and overhangs smaller than this are rounding, not a problem. */
const TOLERANCE_MM = 1;

/** The piece's outline in room coordinates, as convex polygons (see `localParts`). */
export function pieceParts(piece: PieceGeometry): Point[][] {
  const rad = (piece.rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return localParts(piece).map((part) =>
    part.map(({ x, y }) => ({
      x: piece.xMm + x * cos - y * sin,
      y: piece.yMm + x * sin + y * cos,
    })),
  );
}

function partsOverlap(a: Point[][], b: Point[][]): boolean {
  return a.some((pa) => b.some((pb) => polygonsOverlap(pa, pb)));
}

/** Unit normals of a polygon's edges (zero-length edges skipped). */
function axes(points: Point[]): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length > 0) result.push({ x: -(b.y - a.y) / length, y: (b.x - a.x) / length });
  }
  return result;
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
 * Whether two convex polygons overlap by more than the tolerance (separating axis test).
 * Polygons that only touch don't overlap.
 */
export function polygonsOverlap(pa: Point[], pb: Point[]): boolean {
  for (const axis of [...axes(pa), ...axes(pb)]) {
    const ra = project(pa, axis);
    const rb = project(pb, axis);
    if (Math.min(ra.max, rb.max) - Math.max(ra.min, rb.min) <= TOLERANCE_MM) return false;
  }
  return true;
}

/** Whether two pieces overlap; pieces that only touch don't. */
export function overlaps(a: PieceGeometry, b: PieceGeometry): boolean {
  return partsOverlap(pieceParts(a), pieceParts(b));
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
  let best = Infinity;
  for (const pa of pieceParts(a)) {
    for (const pb of pieceParts(b)) {
      for (const [points, other] of [
        [pa, pb],
        [pb, pa],
      ]) {
        for (const p of points) {
          for (let i = 0; i < other.length; i++) {
            best = Math.min(best, pointToSegment(p, other[i], other[(i + 1) % other.length]));
          }
        }
      }
    }
  }
  return best;
}

/**
 * The opening whose wall segment is within `toleranceMm` of `point` (measured to the
 * middle of the wall, which is `wallMm` thick), or null.
 */
export function openingAt<T extends Opening>(
  openings: readonly T[],
  room: RoomSize,
  point: Point,
  toleranceMm: number,
  wallMm: number = WALL_THICKNESS_MM,
): T | null {
  let best: T | null = null;
  let bestDistance = toleranceMm;
  for (const opening of openings) {
    const { start, end, inward } = openingFrame(opening, room);
    const half = wallMm / 2;
    const shift = (p: Point) => ({ x: p.x - inward.x * half, y: p.y - inward.y * half });
    const distance = pointToSegment(point, shift(start), shift(end));
    if (distance <= bestDistance) {
      best = opening;
      bestDistance = distance;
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
  | { kind: 'overlap'; pieceIds: [number, number] }
  | { kind: 'outside'; pieceIds: [number] }
  | { kind: 'hits-fixture'; pieceIds: [number]; fixture: Fixture }
  | { kind: 'fixtures-overlap'; pieceIds: []; fixtures: [Fixture, Fixture] }
  | { kind: 'blocks-opening'; pieceIds: [number]; opening: Opening };

/** Errors are drawn red; warnings (amber) are pieces in the way of a door or window. */
export type Severity = 'error' | 'warning';

export function severity(warning: PlanWarning): Severity {
  return warning.kind === 'blocks-opening' ? 'warning' : 'error';
}

/** The fixtures a warning is about (pieces are in `pieceIds`). */
export function fixtureIdsOf(warning: PlanWarning): number[] {
  if (warning.kind === 'hits-fixture') return [warning.fixture.id];
  if (warning.kind === 'fixtures-overlap') return warning.fixtures.map((f) => f.id);
  return [];
}

/**
 * Everything wrong with a layout: pieces outside the room, overlapping pieces, pieces
 * standing on a fixture and overlapping fixtures (errors), then pieces in a door's swing or
 * right in front of a door or window (warnings). Pieces marked `canOverlap` (rugs, chairs
 * under a table) never count as overlapping. Fixtures are separate units, like kitchen
 * modules: a sink goes beside a counter, not on it.
 */
export function layoutWarnings<T extends PieceGeometry & { id: number; canOverlap?: boolean }>(
  pieces: readonly T[],
  room: RoomSize,
  openings: readonly Opening[] = [],
  fixtures: readonly Fixture[] = [],
): PlanWarning[] {
  const errors: PlanWarning[] = [];
  const warnings: PlanWarning[] = [];
  const zones = openings.map((opening) => ({ opening, zones: keepClearZones(opening, room) }));
  const fixtureParts = fixtures.map((fixture) => ({ fixture, parts: pieceParts(fixture) }));
  for (let i = 0; i < fixtureParts.length; i++) {
    for (let j = i + 1; j < fixtureParts.length; j++) {
      const [a, b] = [fixtureParts[i], fixtureParts[j]];
      if (partsOverlap(a.parts, b.parts)) {
        errors.push({ kind: 'fixtures-overlap', pieceIds: [], fixtures: [a.fixture, b.fixture] });
      }
    }
  }
  for (let i = 0; i < pieces.length; i++) {
    const a = pieces[i];
    if (outsideRoom(a, room)) errors.push({ kind: 'outside', pieceIds: [a.id] });
    for (let j = i + 1; j < pieces.length && !a.canOverlap; j++) {
      const b = pieces[j];
      if (!b.canOverlap && overlaps(a, b)) errors.push({ kind: 'overlap', pieceIds: [a.id, b.id] });
    }
    const parts = pieceParts(a);
    for (const { fixture, parts: fixtureOutline } of a.canOverlap ? [] : fixtureParts) {
      if (partsOverlap(parts, fixtureOutline)) {
        errors.push({ kind: 'hits-fixture', pieceIds: [a.id], fixture });
      }
    }
    for (const { opening, zones: areas } of zones) {
      if (partsOverlap(parts, areas)) {
        warnings.push({ kind: 'blocks-opening', pieceIds: [a.id], opening });
      }
    }
  }
  return [...errors, ...warnings];
}

/** The worst severity per piece id, for colouring pieces on the canvas. */
export function severityByPiece(warnings: readonly PlanWarning[]): Map<number, Severity> {
  return worstSeverity(warnings, (warning) => warning.pieceIds);
}

/** The worst severity per fixture id, for colouring fixtures on the canvas. */
export function severityByFixture(warnings: readonly PlanWarning[]): Map<number, Severity> {
  return worstSeverity(warnings, fixtureIdsOf);
}

function worstSeverity(
  warnings: readonly PlanWarning[],
  ids: (warning: PlanWarning) => readonly number[],
): Map<number, Severity> {
  const result = new Map<number, Severity>();
  for (const warning of warnings) {
    const level = severity(warning);
    for (const id of ids(warning)) {
      if (result.get(id) !== 'error') result.set(id, level);
    }
  }
  return result;
}
