import {
  centreForEdges,
  clampToRoom,
  containsPoint,
  drawOrder,
  fitScale,
  gridFor,
  normalizeRotation,
  pieceAt,
  pieceBounds,
  snapToGrid,
  type PieceGeometry,
} from './planner';

const desk: PieceGeometry = { xMm: 1000, yMm: 500, widthMm: 1200, depthMm: 600, rotationDeg: 0 };

describe('normalizeRotation', () => {
  it('wraps into 0–360 and rounds to 0.1°', () => {
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(375)).toBe(15);
    expect(normalizeRotation(44.96)).toBe(45);
  });
});

describe('pieceBounds', () => {
  it('uses width and depth as-is at 0°', () => {
    expect(pieceBounds(desk)).toEqual({ left: 400, top: 200, right: 1600, bottom: 800 });
  });

  it('swaps width and depth at 90°', () => {
    const bounds = pieceBounds({ ...desk, rotationDeg: 90 });
    expect(bounds.left).toBeCloseTo(700);
    expect(bounds.top).toBeCloseTo(-100);
    expect(bounds.right).toBeCloseTo(1300);
    expect(bounds.bottom).toBeCloseTo(1100);
  });

  it('grows to fit a diagonal piece', () => {
    const square = { xMm: 0, yMm: 0, widthMm: 1000, depthMm: 1000, rotationDeg: 45 };
    expect(pieceBounds(square).right).toBeCloseTo(Math.SQRT2 * 500);
  });
});

describe('centreForEdges', () => {
  it('places the bounding box at the given edges', () => {
    expect(centreForEdges(desk, 0, 0)).toEqual({ x: 600, y: 300 });
    expect(centreForEdges({ ...desk, rotationDeg: 90 }, 0, 0)).toEqual({ x: 300, y: 600 });
  });
});

describe('snapToGrid', () => {
  it('snaps the top-left edges to the grid', () => {
    expect(snapToGrid({ ...desk, xMm: 1040, yMm: 460 }, 100)).toEqual({ x: 1000, y: 500 });
  });

  it('lines up odd sizes by their edges, not their centre', () => {
    const shelf = { xMm: 400, yMm: 400, widthMm: 850, depthMm: 330, rotationDeg: 0 };
    const snapped = snapToGrid(shelf, 100);
    expect(pieceBounds({ ...shelf, xMm: snapped.x, yMm: snapped.y }).left).toBe(0);
  });
});

describe('clampToRoom', () => {
  it('keeps the centre inside the room', () => {
    const room = { widthMm: 3000, lengthMm: 4000 };
    expect(clampToRoom({ x: -10, y: 5000 }, room)).toEqual({ x: 0, y: 4000 });
    expect(clampToRoom({ x: 1500.4, y: 20 }, room)).toEqual({ x: 1500, y: 20 });
  });
});

describe('hit testing', () => {
  it('respects rotation', () => {
    expect(containsPoint(desk, { x: 1500, y: 500 })).toBe(true);
    expect(containsPoint({ ...desk, rotationDeg: 90 }, { x: 1500, y: 500 })).toBe(false);
    expect(containsPoint({ ...desk, rotationDeg: 90 }, { x: 1000, y: 1000 })).toBe(true);
  });

  it('returns the topmost piece', () => {
    const a = { ...desk, id: 1 };
    const b = { ...desk, id: 2 };
    expect(pieceAt([a, b], { x: 1000, y: 500 })?.id).toBe(2);
    expect(pieceAt([a, b], { x: 0, y: 0 })).toBeNull();
  });

  it('draws overlapping pieces first, so a tap picks what stands on them', () => {
    const sofa = { ...desk, id: 1, canOverlap: false };
    const rug = { ...desk, id: 2, canOverlap: true };
    const lamp = { ...desk, id: 3, canOverlap: false };
    const ordered = drawOrder([sofa, rug, lamp]);
    expect(ordered.map((p) => p.id)).toEqual([2, 1, 3]);
    expect(pieceAt(ordered, { x: 1000, y: 500 })?.id).toBe(3);
  });
});

describe('fitScale', () => {
  it('fits the limiting side', () => {
    const room = { widthMm: 4000, lengthMm: 2000 };
    expect(fitScale(room, { width: 420, height: 420 }, 10)).toBeCloseTo(0.1);
    expect(fitScale(room, { width: 0, height: 0 }, 10)).toBe(0);
  });
});

describe('gridFor', () => {
  it('uses 10 cm or 6 inch steps', () => {
    expect(gridFor('metric')).toEqual({ stepMm: 100, majorEvery: 10 });
    expect(gridFor('imperial').stepMm).toBeCloseTo(152.4);
  });
});
