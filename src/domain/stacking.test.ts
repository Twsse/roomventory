import { drawOrder } from './planner';
import { nextStackOrder, restack, type StackMove } from './stacking';

const base = { widthMm: 1000, depthMm: 1000, rotationDeg: 0, canOverlap: false, stackOrder: 0 };
// a, b and c overlap one another; far stands apart.
const a = { ...base, id: 1, xMm: 1000, yMm: 1000 };
const b = { ...base, id: 2, xMm: 1200, yMm: 1000 };
const far = { ...base, id: 3, xMm: 5000, yMm: 5000 };
const c = { ...base, id: 4, xMm: 1400, yMm: 1000 };
const pieces = [a, b, far, c];

function moved(id: number, move: StackMove, list = pieces) {
  const orders = restack(list, id, move);
  if (!orders) return null;
  const next = list.map((p) => ({ ...p, stackOrder: orders.get(p.id) ?? p.stackOrder }));
  return drawOrder(next).map((p) => p.id);
}

describe('restack', () => {
  it('brings a piece to the front or sends it to the back', () => {
    expect(moved(1, 'front')).toEqual([2, 3, 4, 1]);
    expect(moved(4, 'back')).toEqual([4, 1, 2, 3]);
  });

  it('steps past the next piece it overlaps, skipping pieces elsewhere', () => {
    expect(moved(2, 'forward')).toEqual([1, 3, 4, 2]);
    expect(moved(4, 'backward')).toEqual([1, 4, 2, 3]);
    expect(moved(1, 'forward')).toEqual([2, 1, 3, 4]);
  });

  it("returns null when the piece can't move that way", () => {
    expect(restack(pieces, 4, 'front')).toBeNull();
    expect(restack(pieces, 1, 'back')).toBeNull();
    expect(restack(pieces, 3, 'forward')).toBeNull();
    expect(restack(pieces, 99, 'front')).toBeNull();
  });

  it('keeps floor coverings under everything else', () => {
    const rug = { ...a, id: 10, canOverlap: true, floorCovering: true };
    const mat = { ...a, id: 11, canOverlap: true, floorCovering: true };
    const list = [rug, mat, b];
    expect(moved(10, 'front', list)).toEqual([11, 10, 2]);
    expect(restack(list, 2, 'back')).toBeNull();
    expect(restack(list, 11, 'forward')).toBeNull();
  });

  it('keeps pieces that sit on top over the rest', () => {
    const lamp = { ...a, id: 12, canOverlap: true, onTop: true };
    const list = [lamp, b, c];
    expect(moved(12, 'back', list)).toBeNull();
    expect(restack(list, 2, 'front')).not.toBeNull();
    expect(moved(2, 'front', list)).toEqual([4, 2, 12]);
  });

  it('only returns the pieces whose order changes', () => {
    const orders = restack([a, b], 1, 'front');
    // b moves to 0, where it already was; only a changes.
    expect(orders).toEqual(new Map([[1, 1]]));
  });
});

describe('nextStackOrder', () => {
  it('keeps 0 until the layout has a manual order, then goes on top', () => {
    expect(nextStackOrder([])).toBe(0);
    expect(nextStackOrder([a, b])).toBe(0);
    expect(nextStackOrder([a, { ...b, stackOrder: 3 }])).toBe(4);
  });
});
