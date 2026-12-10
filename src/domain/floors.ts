/**
 * Floor finishes for the room planner, all in millimetres (room coordinates as in
 * `planner.ts`). A floor is a flat tint plus at most one faint line pattern drawn at real
 * size, so planks and tiles scale with the room and fade out when they'd be too dense.
 */

import type { Point, RoomSize } from './planner';

export type FloorKind = 'plain' | 'wood' | 'tiles' | 'carpet' | 'stone';

export const FLOOR_KINDS: readonly FloorKind[] = ['plain', 'wood', 'tiles', 'carpet', 'stone'];

export const FLOOR_LABELS: Record<FloorKind, string> = {
  plain: 'Plain',
  wood: 'Wood',
  tiles: 'Tiles',
  carpet: 'Carpet',
  stone: 'Stone',
};

export function toFloorKind(value: string): FloorKind {
  return (FLOOR_KINDS as readonly string[]).includes(value) ? (value as FloorKind) : 'plain';
}

export const PLANK_WIDTH_MM = 180;
export const PLANK_LENGTH_MM = 1200;
export const TILE_MM = 600;

export type Segment = [Point, Point];

/**
 * The floor's lines and how far apart the closest ones are (to fade the pattern out when
 * zoomed out). Wood planks run along the room's longer side with end joints staggered by
 * a third of a plank; tiles are a square grid. Plain, carpet and stone are tint only.
 */
export function floorPattern(
  kind: FloorKind,
  room: RoomSize,
): { lines: Segment[]; spacingMm: number } {
  if (kind === 'tiles') {
    const lines: Segment[] = [];
    for (let x = TILE_MM; x < room.widthMm; x += TILE_MM) {
      lines.push([
        { x, y: 0 },
        { x, y: room.lengthMm },
      ]);
    }
    for (let y = TILE_MM; y < room.lengthMm; y += TILE_MM) {
      lines.push([
        { x: 0, y },
        { x: room.widthMm, y },
      ]);
    }
    return { lines, spacingMm: TILE_MM };
  }
  if (kind === 'wood') {
    // Drawn as if planks run along x, then swapped for rooms longer than they are wide.
    const alongX = room.widthMm >= room.lengthMm;
    const long = alongX ? room.widthMm : room.lengthMm;
    const short = alongX ? room.lengthMm : room.widthMm;
    const at = (u: number, v: number): Point => (alongX ? { x: u, y: v } : { x: v, y: u });
    const lines: Segment[] = [];
    for (let row = 0; row * PLANK_WIDTH_MM < short; row++) {
      const top = row * PLANK_WIDTH_MM;
      const bottom = Math.min(top + PLANK_WIDTH_MM, short);
      if (row > 0) lines.push([at(0, top), at(long, top)]);
      const stagger = ((row % 3) * PLANK_LENGTH_MM) / 3;
      for (let u = stagger || PLANK_LENGTH_MM; u < long; u += PLANK_LENGTH_MM) {
        lines.push([at(u, top), at(u, bottom)]);
      }
    }
    return { lines, spacingMm: PLANK_WIDTH_MM };
  }
  return { lines: [], spacingMm: Infinity };
}
