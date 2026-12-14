import { nearestWallGaps } from './dimensions';

const room = { widthMm: 4000, lengthMm: 3000 };
const piece = { xMm: 1000, yMm: 2000, widthMm: 1000, depthMm: 600, rotationDeg: 0 };

describe('nearestWallGaps', () => {
  it('measures to the nearest side and end walls through the centre', () => {
    expect(nearestWallGaps(piece, room)).toEqual([
      { wall: 'left', from: { x: 0, y: 2000 }, to: { x: 500, y: 2000 }, gapMm: 500 },
      { wall: 'bottom', from: { x: 1000, y: 3000 }, to: { x: 1000, y: 2300 }, gapMm: 700 },
    ]);
  });

  it('picks the right and top walls when they are nearer', () => {
    const gaps = nearestWallGaps({ ...piece, xMm: 3200, yMm: 500 }, room);
    expect(gaps.map((g) => [g.wall, g.gapMm])).toEqual([
      ['right', 300],
      ['top', 200],
    ]);
  });

  it('measures a turned piece from its outline', () => {
    const gaps = nearestWallGaps({ ...piece, rotationDeg: 90 }, room);
    expect(gaps[0]).toMatchObject({ wall: 'left', gapMm: 700 });
  });

  it('leaves out walls the piece touches', () => {
    expect(nearestWallGaps({ ...piece, xMm: 500, yMm: 300 }, room)).toEqual([]);
  });
});
