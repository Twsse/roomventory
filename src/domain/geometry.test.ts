import {
  fitsInRoom,
  gapBetween,
  layoutWarnings,
  outsideRoom,
  overlaps,
  pieceParts,
  severityByPiece,
} from './geometry';
import type { PieceGeometry } from './planner';

const room = { widthMm: 4000, lengthMm: 3000 };

function piece(
  xMm: number,
  yMm: number,
  widthMm = 1000,
  depthMm = 500,
  rotationDeg = 0,
): PieceGeometry {
  return { xMm, yMm, widthMm, depthMm, rotationDeg };
}

describe('pieceParts', () => {
  it('rotates clockwise around the centre', () => {
    const points = pieceParts(piece(0, 0, 1000, 500, 90))[0].map((p) => ({
      x: Math.round(p.x),
      y: Math.round(p.y),
    }));
    expect(points).toEqual([
      { x: 250, y: -500 },
      { x: 250, y: 500 },
      { x: -250, y: 500 },
      { x: -250, y: -500 },
    ]);
  });
});

describe('overlaps', () => {
  it('detects overlapping pieces', () => {
    expect(overlaps(piece(1000, 1000), piece(1500, 1000))).toBe(true);
  });

  it('treats touching pieces as not overlapping', () => {
    expect(overlaps(piece(1000, 1000), piece(2000, 1000))).toBe(false);
  });

  it('uses the rotated shape, not the bounding box', () => {
    // Bounding boxes overlap, but a 45° square's corner doesn't reach the other square.
    const diamond = piece(1000, 1000, 1000, 1000, 45);
    const square = piece(1000 + 707 + 400, 1000 + 707 + 400, 1000, 1000);
    expect(overlaps(diamond, square)).toBe(false);
    expect(overlaps(diamond, piece(1000 + 900, 1000, 1000, 1000))).toBe(true);
  });
});

describe('round and L-shaped pieces', () => {
  const table = { ...piece(1000, 1000, 1000, 1000), shape: 'round' as const };

  it('lets a square tuck into the empty corner beside a round table', () => {
    // The square's corner is inside the table's box but outside the circle.
    expect(overlaps(table, piece(1600, 1600, 400, 400))).toBe(false);
    expect(overlaps(table, piece(1600, 1000, 400, 400))).toBe(true);
  });

  it('leaves the space beside the extra part of an L free', () => {
    // Body 2000 × 1000 with an 800 × 800 extra part: box 1000–3000 × 1100–2900, body
    // 1100–2100, extra part 2100–2900 on the left (1000–1800) or right (2200–3000).
    const sofa = {
      ...piece(2000, 2000, 2000, 1000),
      shape: 'l-left' as const,
      extraWidthMm: 800,
      extraDepthMm: 800,
    };
    expect(overlaps(sofa, piece(2500, 2500, 800, 600))).toBe(false);
    expect(overlaps(sofa, piece(1300, 2500, 800, 600))).toBe(true);
    expect(overlaps({ ...sofa, shape: 'l-right' }, piece(1500, 2500, 800, 600))).toBe(false);
    expect(overlaps({ ...sofa, shape: 'l-right' }, piece(2700, 2500, 800, 600))).toBe(true);
  });
});

describe('gapBetween', () => {
  it('measures the shortest distance between edges', () => {
    expect(gapBetween(piece(1000, 1000), piece(2300, 1000))).toBeCloseTo(300);
  });

  it('is 0 for overlapping pieces', () => {
    expect(gapBetween(piece(1000, 1000), piece(1200, 1000))).toBe(0);
  });

  it('measures corner to corner diagonally', () => {
    expect(gapBetween(piece(500, 250), piece(1800, 1150))).toBeCloseTo(500);
  });
});

describe('outsideRoom', () => {
  it('flags pieces sticking out of the room', () => {
    expect(outsideRoom(piece(400, 1000), room)).toBe(true);
    expect(outsideRoom(piece(500, 250), room)).toBe(false);
  });
});

describe('fitsInRoom', () => {
  it('accepts either orientation', () => {
    expect(fitsInRoom({ widthMm: 3500, depthMm: 1000 }, room)).toBe(true);
    expect(fitsInRoom({ widthMm: 1000, depthMm: 3500 }, room)).toBe(true);
    expect(fitsInRoom({ widthMm: 4100, depthMm: 500 }, room)).toBe(false);
    expect(fitsInRoom({ widthMm: 3500, depthMm: 3500 }, room)).toBe(false);
  });
});

describe('layoutWarnings', () => {
  const withId = (id: number, p: PieceGeometry) => ({ ...p, id });

  it('reports overlapping pieces and pieces outside the room', () => {
    const warnings = layoutWarnings(
      [withId(1, piece(1000, 1000)), withId(2, piece(1500, 1000)), withId(3, piece(0, 2000))],
      room,
    );
    expect(warnings).toEqual([
      { kind: 'overlap', pieceIds: [1, 2] },
      { kind: 'outside', pieceIds: [3] },
    ]);
  });

  it('lets pieces marked canOverlap overlap, but still checks the walls', () => {
    const sofa = withId(1, piece(1000, 1000));
    const rug = { ...withId(2, piece(1000, 1000, 2000, 1400)), canOverlap: true };
    const table = withId(3, piece(1500, 1000));
    const strayRug = { ...withId(4, piece(0, 2000)), canOverlap: true };
    expect(layoutWarnings([sofa, rug, table, strayRug], room)).toEqual([
      { kind: 'overlap', pieceIds: [1, 3] },
      { kind: 'outside', pieceIds: [4] },
    ]);
  });

  it('is happy with pieces pushed together and against the walls', () => {
    const bed = withId(1, piece(500, 250));
    const nightstand = withId(2, piece(1250, 250, 500, 500));
    expect(layoutWarnings([bed, nightstand], room)).toEqual([]);
  });
});

describe('severityByPiece', () => {
  it('maps each involved piece to its severity', () => {
    const map = severityByPiece([
      { kind: 'overlap', pieceIds: [1, 2] },
      { kind: 'outside', pieceIds: [3] },
    ]);
    expect([...map.entries()]).toEqual([
      [1, 'error'],
      [2, 'error'],
      [3, 'error'],
    ]);
  });
});
