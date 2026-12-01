/**
 * Doors and windows in a room's walls, all in millimetres (room coordinates as in
 * `planner.ts`). An opening's offset is measured from the wall's start corner: the left
 * corner for the top and bottom walls, the top corner for the left and right walls.
 */

import type { Point, RoomSize } from './planner';

export type Wall = 'top' | 'right' | 'bottom' | 'left';

export type Opening = {
  id: number;
  kind: 'door' | 'window';
  wall: Wall;
  offsetMm: number;
  widthMm: number;
  /** Doors only: which end of the opening the hinge is at. */
  hinge: 'start' | 'end';
  /** Doors only: whether the door swings into the room. */
  swing: 'in' | 'out';
};

/** How thick walls are drawn; the room's size is measured inside them. */
export const WALL_THICKNESS_MM = 100;

/** Furniture closer than this in front of a door or window is flagged. */
export const OPENING_CLEARANCE_MM = 250;

export const DEFAULT_DOOR_WIDTH_MM = 800;
export const DEFAULT_WINDOW_WIDTH_MM = 1000;

export function wallLength(wall: Wall, room: RoomSize): number {
  return wall === 'top' || wall === 'bottom' ? room.widthMm : room.lengthMm;
}

/** Fits the opening on its wall (e.g. after the room got smaller). */
export function fitToWall<T extends Pick<Opening, 'wall' | 'offsetMm' | 'widthMm'>>(
  opening: T,
  room: RoomSize,
): T {
  const length = wallLength(opening.wall, room);
  const widthMm = Math.min(opening.widthMm, length);
  const offsetMm = Math.min(Math.max(opening.offsetMm, 0), length - widthMm);
  return { ...opening, widthMm, offsetMm };
}

/** The offset that centres an opening of `widthMm` on the wall. */
export function centredOffset(wall: Wall, widthMm: number, room: RoomSize): number {
  return Math.max(Math.round((wallLength(wall, room) - widthMm) / 2), 0);
}

/**
 * Where the opening sits: its two ends on the wall's inner face, and the unit vector
 * pointing into the room.
 */
export function openingFrame(
  opening: Opening,
  room: RoomSize,
): { start: Point; end: Point; inward: Point } {
  const { offsetMm, widthMm } = fitToWall(opening, room);
  switch (opening.wall) {
    case 'top':
      return {
        start: { x: offsetMm, y: 0 },
        end: { x: offsetMm + widthMm, y: 0 },
        inward: { x: 0, y: 1 },
      };
    case 'bottom':
      return {
        start: { x: offsetMm, y: room.lengthMm },
        end: { x: offsetMm + widthMm, y: room.lengthMm },
        inward: { x: 0, y: -1 },
      };
    case 'left':
      return {
        start: { x: 0, y: offsetMm },
        end: { x: 0, y: offsetMm + widthMm },
        inward: { x: 1, y: 0 },
      };
    case 'right':
      return {
        start: { x: room.widthMm, y: offsetMm },
        end: { x: room.widthMm, y: offsetMm + widthMm },
        inward: { x: -1, y: 0 },
      };
  }
}

/**
 * A door's swing as a convex polygon: the hinge, then points along the arc from the
 * closed leaf tip (at the other end of the opening) to the open tip (90° into the room, or
 * out of it for doors that open outwards).
 */
export function doorSwing(opening: Opening, room: RoomSize, segments = 8): Point[] {
  const { start, end, inward } = openingFrame(opening, room);
  const [hinge, tip] = opening.hinge === 'start' ? [start, end] : [end, start];
  const radius = Math.hypot(tip.x - hinge.x, tip.y - hinge.y);
  const side = opening.swing === 'in' ? 1 : -1;
  const closed = Math.atan2(tip.y - hinge.y, tip.x - hinge.x);
  const open = Math.atan2(inward.y * side, inward.x * side);
  // Turn the short way round (always 90°).
  let delta = open - closed;
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta < -Math.PI) delta += 2 * Math.PI;
  const arc: Point[] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = closed + (delta * i) / segments;
    arc.push({ x: hinge.x + radius * Math.cos(angle), y: hinge.y + radius * Math.sin(angle) });
  }
  return [hinge, ...arc];
}

/** The strip inside the room in front of the opening that furniture shouldn't stand in. */
export function clearZone(opening: Opening, room: RoomSize): Point[] {
  const { start, end, inward } = openingFrame(opening, room);
  const dx = inward.x * OPENING_CLEARANCE_MM;
  const dy = inward.y * OPENING_CLEARANCE_MM;
  return [start, end, { x: end.x + dx, y: end.y + dy }, { x: start.x + dx, y: start.y + dy }];
}

/** Convex areas that should stay free: the clear strip, plus the swing of inward doors. */
export function keepClearZones(opening: Opening, room: RoomSize): Point[][] {
  const zones = [clearZone(opening, room)];
  if (opening.kind === 'door' && opening.swing === 'in') zones.push(doorSwing(opening, room));
  return zones;
}
