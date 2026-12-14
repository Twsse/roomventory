/**
 * Built-in fixtures (counters, sinks, toilets, bathtubs…), all in millimetres. They belong
 * to the room, so every layout of it shows them. Like pieces they are positioned by their
 * centre and rotated clockwise around it (see `planner.ts`); at 0° the back is against
 * the top and the front faces down.
 */

import type { Wall } from './openings';
import {
  centreForEdges,
  pieceBounds,
  type PieceGeometry,
  type Point,
  type RoomSize,
} from './planner';

export type FixtureKind =
  'counter' | 'sink' | 'stove' | 'fridge' | 'toilet' | 'washbasin' | 'bathtub' | 'shower' | 'other';

export const FIXTURE_KINDS: readonly FixtureKind[] = [
  'counter',
  'sink',
  'stove',
  'fridge',
  'toilet',
  'washbasin',
  'bathtub',
  'shower',
  'other',
];

export function toFixtureKind(value: string): FixtureKind {
  return (FIXTURE_KINDS as readonly string[]).includes(value) ? (value as FixtureKind) : 'other';
}

export type Fixture = {
  id: number;
  kind: FixtureKind;
  /** Own name; null shows the kind's name. */
  label: string | null;
  xMm: number;
  yMm: number;
  widthMm: number;
  depthMm: number;
  rotationDeg: number;
};

/** Each kind's name and a typical size, used when one is added. */
export const FIXTURE_DEFAULTS: Record<
  FixtureKind,
  { name: string; widthMm: number; depthMm: number }
> = {
  counter: { name: 'Counter', widthMm: 1200, depthMm: 600 },
  sink: { name: 'Sink', widthMm: 800, depthMm: 600 },
  stove: { name: 'Stove', widthMm: 600, depthMm: 600 },
  fridge: { name: 'Fridge', widthMm: 600, depthMm: 650 },
  toilet: { name: 'Toilet', widthMm: 400, depthMm: 650 },
  washbasin: { name: 'Washbasin', widthMm: 600, depthMm: 450 },
  bathtub: { name: 'Bathtub', widthMm: 1700, depthMm: 750 },
  shower: { name: 'Shower', widthMm: 900, depthMm: 900 },
  other: { name: 'Built-in', widthMm: 1000, depthMm: 600 },
};

export function fixtureName(fixture: Pick<Fixture, 'kind' | 'label'>): string {
  return fixture.label?.trim() || FIXTURE_DEFAULTS[fixture.kind].name;
}

/**
 * Fixtures in drawing order: counters and other large built-ins first, so a sink or stove
 * set into a counter is drawn (and tapped) on top of it.
 */
export function fixtureDrawOrder<T extends Pick<Fixture, 'kind'>>(fixtures: readonly T[]): T[] {
  const under = (f: T) => f.kind === 'counter' || f.kind === 'other';
  return [...fixtures.filter(under), ...fixtures.filter((f) => !under(f))];
}

/** The rotation that puts a fixture's back against `wall`, facing into the room. */
export function rotationFacingAway(wall: Wall): number {
  return { top: 0, right: 90, bottom: 180, left: 270 }[wall];
}

function boxSize(geometry: PieceGeometry) {
  const b = pieceBounds(geometry);
  return { b, w: b.right - b.left, h: b.bottom - b.top };
}

/** The centre that keeps the whole fixture inside the room (its top-left if it's too big). */
export function keepInRoom(geometry: PieceGeometry, room: RoomSize): Point {
  const { b, w, h } = boxSize(geometry);
  return centreForEdges(
    geometry,
    Math.max(Math.min(b.left, room.widthMm - w), 0),
    Math.max(Math.min(b.top, room.lengthMm - h), 0),
  );
}

/**
 * The centre that pushes the fixture flush against any wall its edge is within
 * `toleranceMm` of; in a corner it touches both walls.
 */
export function snapToWalls(geometry: PieceGeometry, room: RoomSize, toleranceMm: number): Point {
  const { b, w, h } = boxSize(geometry);
  let left = b.left;
  let top = b.top;
  if (Math.abs(b.left) <= toleranceMm) left = 0;
  else if (Math.abs(room.widthMm - b.right) <= toleranceMm) left = room.widthMm - w;
  if (Math.abs(b.top) <= toleranceMm) top = 0;
  else if (Math.abs(room.lengthMm - b.bottom) <= toleranceMm) top = room.lengthMm - h;
  return centreForEdges(geometry, left, top);
}

/**
 * Turns the fixture to back onto `wall` and moves it flush against it, keeping roughly
 * where it was along the wall.
 */
export function againstWall<T extends PieceGeometry>(fixture: T, wall: Wall, room: RoomSize): T {
  const turned = { ...fixture, rotationDeg: rotationFacingAway(wall) };
  const { b, w, h } = boxSize(turned);
  const left = wall === 'left' ? 0 : wall === 'right' ? room.widthMm - w : b.left;
  const top = wall === 'top' ? 0 : wall === 'bottom' ? room.lengthMm - h : b.top;
  const flush = { ...turned, ...xy(centreForEdges(turned, left, top)) };
  return { ...flush, ...xy(keepInRoom(flush, room)) };
}

function xy(point: Point): { xMm: number; yMm: number } {
  return { xMm: point.x, yMm: point.y };
}

/**
 * The fixtures moved back inside the room where they stick out, e.g. after the room was
 * made smaller. Like doors and windows, this is applied when drawing; the fitted position
 * is saved the next time the fixture is changed.
 */
export function fitFixturesToRoom<T extends Fixture>(fixtures: readonly T[], room: RoomSize): T[] {
  return fixtures.map((fixture) => ({ ...fixture, ...xy(keepInRoom(fixture, room)) }));
}
