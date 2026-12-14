/**
 * Dimension lines for the room planner, all in millimetres (room coordinates as in
 * `planner.ts`): how far a piece is from the walls nearest to it.
 */

import type { Wall } from './openings';
import { pieceBounds, type PieceGeometry, type Point, type RoomSize } from './planner';

/** A measured gap: from the wall (`from`) straight across to the piece's edge (`to`). */
export type WallGap = { wall: Wall; from: Point; to: Point; gapMm: number };

/**
 * The gaps to the nearest side wall (left or right) and the nearest end wall (top or
 * bottom), measured from the piece's outline along lines through its centre. A piece
 * touching or past a wall has no gap on that axis. On a tie the left or top wall wins.
 */
export function nearestWallGaps(piece: PieceGeometry, room: RoomSize): WallGap[] {
  // The axis-aligned box touches the outline on every side, so its gaps are exact.
  const b = pieceBounds(piece);
  const y = Math.min(Math.max(piece.yMm, 0), room.lengthMm);
  const x = Math.min(Math.max(piece.xMm, 0), room.widthMm);
  const left = b.left;
  const right = room.widthMm - b.right;
  const top = b.top;
  const bottom = room.lengthMm - b.bottom;

  const gaps: WallGap[] = [];
  const side: WallGap =
    left <= right
      ? { wall: 'left', from: { x: 0, y }, to: { x: b.left, y }, gapMm: left }
      : { wall: 'right', from: { x: room.widthMm, y }, to: { x: b.right, y }, gapMm: right };
  const end: WallGap =
    top <= bottom
      ? { wall: 'top', from: { x, y: 0 }, to: { x, y: b.top }, gapMm: top }
      : { wall: 'bottom', from: { x, y: room.lengthMm }, to: { x, y: b.bottom }, gapMm: bottom };
  // Under a millimetre is touching (or rounding).
  for (const gap of [side, end]) if (gap.gapMm >= 1) gaps.push(gap);
  return gaps;
}
