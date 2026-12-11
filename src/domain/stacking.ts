/**
 * Moving a planner piece over or under the others. The result is a full manual order:
 * every piece gets its position in the new drawing order as its `stackOrder`.
 */

import { overlaps } from './geometry';
import { drawOrder, layerOf, type PieceGeometry, type Stackable } from './planner';

export type StackMove = 'front' | 'forward' | 'backward' | 'back';

type StackPiece = PieceGeometry & Stackable & { id: number };

/**
 * The new stacking order after moving piece `id`, as a map from piece id to `stackOrder`
 * holding only the pieces that change; null when the piece can't move that way. The
 * overlap choice keeps its layer (rugs under everything, a lamp on top), so a piece only
 * moves among pieces with the same choice.
 * "Forward" and "backward" step past the next piece it actually overlaps, so a tap always
 * makes a visible change.
 */
export function restack<T extends StackPiece>(
  pieces: readonly T[],
  id: number,
  move: StackMove,
): Map<number, number> | null {
  const order = drawOrder(pieces);
  const from = order.findIndex((p) => p.id === id);
  if (from < 0) return null;
  const piece = order[from];
  const group = order
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => layerOf(p) === layerOf(piece))
    .map(({ index }) => index);
  const above = group.filter((index) => index > from);
  const below = group.filter((index) => index < from).reverse();
  const overlapping = (index: number) => overlaps(piece, order[index]);
  const to =
    move === 'front'
      ? above.at(-1)
      : move === 'back'
        ? below.at(-1)
        : move === 'forward'
          ? above.find(overlapping)
          : below.find(overlapping);
  if (to === undefined) return null;

  const next = order.filter((p) => p.id !== id);
  next.splice(to, 0, piece);
  const changes = new Map<number, number>();
  next.forEach((p, index) => {
    if ((p.stackOrder ?? 0) !== index) changes.set(p.id, index);
  });
  return changes;
}

/**
 * The stacking order for a newly added piece: on top once the layout has a manual order,
 * otherwise 0 so the automatic order (see `drawOrder`) still applies.
 */
export function nextStackOrder(pieces: readonly Stackable[]): number {
  const highest = Math.max(0, ...pieces.map((p) => p.stackOrder ?? 0));
  return highest > 0 ? highest + 1 : 0;
}
