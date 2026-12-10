import {
  againstWall,
  fixtureDrawOrder,
  fitFixturesToRoom,
  fixtureName,
  keepInRoom,
  rotationFacingAway,
  snapToWalls,
  toFixtureKind,
  type Fixture,
} from './fixtures';
import { layoutWarnings, severityByFixture } from './geometry';

const room = { widthMm: 4000, lengthMm: 3000 };

function fixture(overrides: Partial<Fixture> = {}): Fixture {
  return {
    id: 1,
    kind: 'counter',
    label: null,
    xMm: 2000,
    yMm: 1500,
    widthMm: 1200,
    depthMm: 600,
    rotationDeg: 0,
    ...overrides,
  };
}

describe('fixtures', () => {
  it('names fixtures by their label or kind', () => {
    expect(fixtureName(fixture())).toBe('Counter');
    expect(fixtureName(fixture({ label: '  Island ' }))).toBe('Island');
    expect(fixtureName(fixture({ label: ' ' }))).toBe('Counter');
    expect(toFixtureKind('bathtub')).toBe('bathtub');
    expect(toFixtureKind('jacuzzi')).toBe('other');
  });

  it('draws counters under sinks and stoves', () => {
    const order = fixtureDrawOrder([
      fixture({ id: 1, kind: 'sink' }),
      fixture({ id: 2, kind: 'counter' }),
      fixture({ id: 3, kind: 'stove' }),
    ]);
    expect(order.map((f) => f.id)).toEqual([2, 1, 3]);
  });

  it('keeps a fixture wholly inside the room', () => {
    expect(keepInRoom(fixture({ xMm: 100, yMm: 2900 }), room)).toEqual({ x: 600, y: 2700 });
    expect(keepInRoom(fixture(), room)).toEqual({ x: 2000, y: 1500 });
  });

  it('moves fixtures back inside a room that got smaller', () => {
    const small = { widthMm: 2000, lengthMm: 2000 };
    expect(fitFixturesToRoom([fixture({ xMm: 3400, yMm: 300 })], small)).toMatchObject([
      { xMm: 1400, yMm: 300 },
    ]);
  });

  it('snaps flush to walls within the tolerance, both in a corner', () => {
    expect(snapToWalls(fixture({ xMm: 650, yMm: 350 }), room, 100)).toEqual({ x: 600, y: 300 });
    expect(snapToWalls(fixture({ xMm: 3350, yMm: 1500 }), room, 100)).toEqual({
      x: 3400,
      y: 1500,
    });
    expect(snapToWalls(fixture(), room, 100)).toEqual({ x: 2000, y: 1500 });
  });

  it('turns a fixture to back onto a wall and puts it flush against it', () => {
    expect([...(['top', 'right', 'bottom', 'left'] as const)].map(rotationFacingAway)).toEqual([
      0, 90, 180, 270,
    ]);
    expect(againstWall(fixture(), 'top', room)).toMatchObject({ xMm: 2000, yMm: 300 });
    // Turned 90°, the 600 mm depth runs along x, so its centre is 300 mm off the wall.
    expect(againstWall(fixture(), 'right', room)).toMatchObject({
      rotationDeg: 90,
      xMm: 3700,
      yMm: 1500,
    });
    expect(againstWall(fixture({ xMm: 3900 }), 'bottom', room)).toMatchObject({
      rotationDeg: 180,
      xMm: 3400,
      yMm: 2700,
    });
  });

  it('flags overlapping fixtures, but not ones that only touch', () => {
    const counter = fixture({ id: 10, xMm: 600, yMm: 300 });
    const sink = fixture({ id: 11, kind: 'sink', widthMm: 800, xMm: 1600, yMm: 300 });
    expect(layoutWarnings([], room, [], [counter, sink])).toEqual([]);
    const moved = { ...sink, xMm: 1500 };
    const warnings = layoutWarnings([], room, [], [counter, moved]);
    expect(warnings).toEqual([
      { kind: 'fixtures-overlap', pieceIds: [], fixtures: [counter, moved] },
    ]);
    expect(severityByFixture(warnings)).toEqual(
      new Map([
        [10, 'error'],
        [11, 'error'],
      ]),
    );
  });

  it('flags furniture on a fixture, but not overlap-able pieces', () => {
    const counter = fixture({ id: 10, yMm: 300 });
    const sink = fixture({ id: 11, kind: 'sink', widthMm: 800, xMm: 3000, yMm: 300 });
    const table = { id: 1, xMm: 2000, yMm: 700, widthMm: 800, depthMm: 800, rotationDeg: 0 };
    const rug = { ...table, id: 2, canOverlap: true };
    const warnings = layoutWarnings([table, rug], room, [], [counter, sink]);
    expect(warnings).toEqual([{ kind: 'hits-fixture', pieceIds: [1], fixture: counter }]);
    expect(severityByFixture(warnings)).toEqual(new Map([[10, 'error']]));
    expect(layoutWarnings([{ ...table, yMm: 1500 }], room, [], [counter])).toEqual([]);
  });
});
