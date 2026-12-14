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
  snapFromWalls,
  centreAtDistances,
  distancesFrom,
  snapToGrid,
  footprintBox,
  lExtra,
  overlapFlags,
  overlapOf,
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

  it('draws lower pieces under taller ones, whatever order they were added in', () => {
    const bed = { ...desk, id: 1, canOverlap: false, heightMm: 500 };
    const rug = { ...desk, id: 2, canOverlap: false, heightMm: 10 };
    const wardrobe = { ...desk, id: 3, canOverlap: false, heightMm: 2000 };
    const unknown = { ...desk, id: 4, canOverlap: false, heightMm: null };
    const chair = { ...desk, id: 5, canOverlap: true, heightMm: 900 };
    const ordered = drawOrder([wardrobe, bed, unknown, rug, chair]);
    expect(ordered.map((p) => p.id)).toEqual([5, 2, 1, 4, 3]);
  });
});

describe('drawOrder with floor coverings and a manual order', () => {
  it('keeps floor coverings under everything, even low pieces that can overlap', () => {
    const rug = { ...desk, id: 1, canOverlap: true, floorCovering: true, heightMm: null };
    const desk2 = { ...desk, id: 2, canOverlap: true, heightMm: 700 };
    const lamp = { ...desk, id: 3, canOverlap: false, heightMm: 300 };
    expect(drawOrder([desk2, lamp, rug]).map((p) => p.id)).toEqual([1, 2, 3]);
  });

  it('puts the overlap layer before the manual order, and the manual order before height', () => {
    const table = { ...desk, id: 1, canOverlap: false, stackOrder: 0, heightMm: 700 };
    const chair = { ...desk, id: 2, canOverlap: true, stackOrder: 9 };
    const rug = { ...desk, id: 3, canOverlap: true, floorCovering: true, stackOrder: 5 };
    const shelf = { ...desk, id: 4, canOverlap: false, stackOrder: 1, heightMm: 300 };
    expect(drawOrder([table, chair, rug, shelf]).map((p) => p.id)).toEqual([3, 2, 1, 4]);
  });

  it('draws pieces that sit on top over everything else, whatever their height', () => {
    const table = { ...desk, id: 1, canOverlap: false, heightMm: 750, stackOrder: 3 };
    const lamp = { ...desk, id: 2, canOverlap: true, onTop: true, heightMm: 400 };
    const chair = { ...desk, id: 3, canOverlap: true, heightMm: 900 };
    expect(drawOrder([lamp, table, chair]).map((p) => p.id)).toEqual([3, 1, 2]);
  });
});

describe('overlapOf and overlapFlags', () => {
  it('round-trips every choice', () => {
    for (const overlap of ['none', 'under', 'top', 'floor'] as const) {
      expect(overlapOf(overlapFlags(overlap))).toBe(overlap);
    }
  });

  it('lets every choice but none overlap freely', () => {
    expect(overlapFlags('none').canOverlap).toBe(false);
    expect(overlapFlags('top')).toEqual({ canOverlap: true, floorCovering: false, onTop: true });
  });
});

describe('fitScale', () => {
  it('fits the limiting side', () => {
    const room = { widthMm: 4000, lengthMm: 2000 };
    expect(fitScale(room, { width: 420, height: 420 }, 10)).toBeCloseTo(0.1);
    expect(fitScale(room, { width: 0, height: 0 }, 10)).toBe(0);
  });
});

describe('snapFromWalls', () => {
  const room = { widthMm: 2500, lengthMm: 2475 };
  const sink = { xMm: 0, yMm: 0, widthMm: 800, depthMm: 600, rotationDeg: 0 };

  it('counts steps from the nearest walls', () => {
    // Near the bottom-right: 120 mm from the right wall and 230 mm from the bottom one.
    const piece = { ...sink, xMm: 2500 - 120 - 400, yMm: 2475 - 230 - 300 };
    expect(snapFromWalls(piece, 50, room)).toEqual({ x: 2500 - 100 - 400, y: 2475 - 250 - 300 });
  });

  it('counts from the left and top walls when they are nearer', () => {
    expect(snapFromWalls({ ...sink, xMm: 420 + 400, yMm: 130 + 300 }, 50, room)).toEqual({
      x: 400 + 400,
      y: 150 + 300,
    });
  });
});

describe('distancesFrom / centreAtDistances', () => {
  const room = { widthMm: 2500, lengthMm: 2000 };
  const sink = { xMm: 2000, yMm: 1600, widthMm: 800, depthMm: 600, rotationDeg: 0 };

  it('measures from any corner and back', () => {
    const from = { x: 'right', y: 'bottom' } as const;
    expect(distancesFrom(sink, room, from)).toEqual({ x: 100, y: 100 });
    expect(distancesFrom(sink, room, { x: 'left', y: 'top' })).toEqual({ x: 1600, y: 1300 });
    expect(centreAtDistances(sink, room, from, 150, 0)).toEqual({ x: 1950, y: 1700 });
  });

  it('uses the turned outline', () => {
    const turned = { ...sink, rotationDeg: 90 };
    // Turned, it is 600 wide along x, so its centre sits 300 mm in from the right edge.
    expect(centreAtDistances(turned, room, { x: 'right', y: 'top' }, 0, 0)).toEqual({
      x: 2200,
      y: 400,
    });
  });
});

describe('gridFor', () => {
  it('uses 10 cm or 6 inch steps', () => {
    expect(gridFor('metric')).toEqual({ stepMm: 100, majorEvery: 10, snapMm: 50 });
    expect(gridFor('imperial').stepMm).toBeCloseTo(152.4);
  });
});

describe('round and L-shaped pieces', () => {
  it('uses the ellipse, not its box, for bounds and hits', () => {
    const table: PieceGeometry = { ...desk, widthMm: 1000, depthMm: 1000, shape: 'round' };
    const b = pieceBounds({ ...table, rotationDeg: 45 });
    expect(b.right - b.left).toBeCloseTo(1000);
    expect(containsPoint(table, { x: 1000, y: 500 })).toBe(true);
    expect(containsPoint(table, { x: 1450, y: 950 })).toBe(false);
  });

  it('adds the extra part below the body, on the chosen side', () => {
    // Body 1200 × 600 at 400–1600 × 200–800 when on its own; with a 400 × 400 extra part the
    // box is 1200 × 1000, centred on the piece: 400–1600 × 0–1000, body 0–600.
    const sofa: PieceGeometry = {
      ...desk,
      shape: 'l-right',
      extraWidthMm: 400,
      extraDepthMm: 400,
    };
    expect(footprintBox(sofa)).toEqual({ widthMm: 1200, depthMm: 1000 });
    expect(pieceBounds(sofa)).toEqual({ left: 400, top: 0, right: 1600, bottom: 1000 });
    expect(containsPoint(sofa, { x: 500, y: 300 })).toBe(true);
    expect(containsPoint(sofa, { x: 1500, y: 900 })).toBe(true);
    expect(containsPoint(sofa, { x: 500, y: 900 })).toBe(false);
    expect(containsPoint({ ...sofa, shape: 'l-left' }, { x: 500, y: 900 })).toBe(true);
  });

  it('defaults the extra part to 60% of the depth, never wider than the body', () => {
    expect(lExtra({ ...desk, shape: 'l-left' })).toEqual({ widthMm: 360, depthMm: 360 });
    expect(lExtra({ ...desk, shape: 'l-left', extraWidthMm: 5000 }).widthMm).toBe(1200);
  });
});
