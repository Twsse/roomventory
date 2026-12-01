import { layoutWarnings, openingAt, polygonsOverlap } from './geometry';
import {
  centredOffset,
  clearZone,
  doorSwing,
  fitToWall,
  openingFrame,
  type Opening,
} from './openings';

const room = { widthMm: 4000, lengthMm: 3000 };

function opening(overrides: Partial<Opening> = {}): Opening {
  return {
    id: 1,
    kind: 'door',
    wall: 'top',
    offsetMm: 1000,
    widthMm: 800,
    hinge: 'start',
    swing: 'in',
    ...overrides,
  };
}

const round = (points: { x: number; y: number }[]) =>
  points.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));

describe('openingFrame', () => {
  it('places openings on each wall, facing into the room', () => {
    expect(openingFrame(opening(), room)).toEqual({
      start: { x: 1000, y: 0 },
      end: { x: 1800, y: 0 },
      inward: { x: 0, y: 1 },
    });
    expect(openingFrame(opening({ wall: 'right' }), room)).toEqual({
      start: { x: 4000, y: 1000 },
      end: { x: 4000, y: 1800 },
      inward: { x: -1, y: 0 },
    });
  });
});

describe('fitToWall and centredOffset', () => {
  it('keeps openings on the wall', () => {
    expect(fitToWall(opening({ offsetMm: 3500 }), room).offsetMm).toBe(3200);
    expect(fitToWall(opening({ wall: 'left', widthMm: 5000 }), room)).toMatchObject({
      offsetMm: 0,
      widthMm: 3000,
    });
  });

  it('centres an opening', () => {
    expect(centredOffset('top', 800, room)).toBe(1600);
    expect(centredOffset('left', 5000, room)).toBe(0);
  });
});

describe('doorSwing', () => {
  it('sweeps a quarter circle from the closed leaf into the room', () => {
    const swing = round(doorSwing(opening(), room, 2));
    expect(swing).toEqual([
      { x: 1000, y: 0 }, // hinge
      { x: 1800, y: 0 }, // closed
      { x: 1566, y: 566 },
      { x: 1000, y: 800 }, // open
    ]);
  });

  it('hinges at the other end and swings outwards when asked', () => {
    const swing = round(doorSwing(opening({ hinge: 'end', swing: 'out' }), room, 1));
    expect(swing).toEqual([
      { x: 1800, y: 0 },
      { x: 1000, y: 0 },
      { x: 1800, y: -800 },
    ]);
  });
});

describe('clearZone', () => {
  it('is a 25 cm strip in front of the opening', () => {
    expect(clearZone(opening({ kind: 'window', wall: 'bottom' }), room)).toEqual([
      { x: 1000, y: 3000 },
      { x: 1800, y: 3000 },
      { x: 1800, y: 2750 },
      { x: 1000, y: 2750 },
    ]);
  });
});

describe('polygonsOverlap', () => {
  it('works for non-rectangles', () => {
    const triangle = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 100 },
    ];
    const square = (x: number) => [
      { x, y: x },
      { x: x + 50, y: x },
      { x: x + 50, y: x + 50 },
      { x, y: x + 50 },
    ];
    expect(polygonsOverlap(triangle, square(20))).toBe(true);
    expect(polygonsOverlap(triangle, square(60))).toBe(false);
  });
});

describe('layoutWarnings with openings', () => {
  const piece = (id: number, xMm: number, yMm: number) => ({
    id,
    xMm,
    yMm,
    widthMm: 400,
    depthMm: 400,
    rotationDeg: 0,
  });

  it('flags pieces in a door swing or in front of a window, after errors', () => {
    const door = opening();
    const window = opening({ id: 2, kind: 'window', wall: 'left', offsetMm: 1000 });
    const warnings = layoutWarnings(
      [piece(1, 1300, 600), piece(2, 400, 1500), piece(3, 3000, 1500), piece(4, 3100, 1500)],
      room,
      [door, window],
    );
    expect(warnings.map((w) => [w.kind, w.pieceIds])).toEqual([
      ['overlap', [3, 4]],
      ['blocks-opening', [1]],
      ['blocks-opening', [2]],
    ]);
  });

  it('ignores pieces just outside the swing arc', () => {
    // The square's near corner is outside the 800 mm arc, though inside its bounding box.
    expect(layoutWarnings([piece(1, 1800, 800)], room, [opening()])).toEqual([]);
  });

  it('only checks the strip for doors that open outwards', () => {
    const outward = opening({ swing: 'out' });
    expect(layoutWarnings([piece(1, 1300, 600)], room, [outward])).toEqual([]);
    expect(layoutWarnings([piece(1, 1300, 400)], room, [outward])).toHaveLength(1);
  });
});

describe('openingAt', () => {
  it('finds the opening nearest a point on the wall', () => {
    const door = opening();
    const window = opening({ id: 2, kind: 'window', wall: 'left' });
    expect(openingAt([door, window], room, { x: 1400, y: -50 }, 100)).toBe(door);
    expect(openingAt([door, window], room, { x: 80, y: 1500 }, 200)).toBe(window);
    expect(openingAt([door, window], room, { x: 2500, y: 0 }, 100)).toBeNull();
  });
});
