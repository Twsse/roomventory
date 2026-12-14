import { floorPattern, PLANK_LENGTH_MM, PLANK_WIDTH_MM, TILE_MM, toFloorKind } from './floors';

describe('floorPattern', () => {
  it('draws nothing for tint-only floors', () => {
    const room = { widthMm: 3000, lengthMm: 2000 };
    for (const kind of ['plain', 'carpet', 'stone'] as const) {
      expect(floorPattern(kind, room)).toEqual({ lines: [], spacingMm: Infinity });
    }
  });

  it('draws tiles as a grid inside the room', () => {
    const { lines, spacingMm } = floorPattern('tiles', { widthMm: 1800, lengthMm: 1300 });
    expect(spacingMm).toBe(TILE_MM);
    // Two upright lines (600, 1200) and two level ones (600, 1200).
    expect(lines).toEqual([
      [
        { x: 600, y: 0 },
        { x: 600, y: 1300 },
      ],
      [
        { x: 1200, y: 0 },
        { x: 1200, y: 1300 },
      ],
      [
        { x: 0, y: 600 },
        { x: 1800, y: 600 },
      ],
      [
        { x: 0, y: 1200 },
        { x: 1800, y: 1200 },
      ],
    ]);
  });

  it('runs planks along the longer side with staggered joints', () => {
    const wide = floorPattern('wood', { widthMm: 2500, lengthMm: 360 });
    expect(wide.spacingMm).toBe(PLANK_WIDTH_MM);
    expect(wide.lines).toEqual([
      // First row: joints every plank length.
      [
        { x: PLANK_LENGTH_MM, y: 0 },
        { x: PLANK_LENGTH_MM, y: 180 },
      ],
      [
        { x: 2400, y: 0 },
        { x: 2400, y: 180 },
      ],
      // The seam between the rows, then the second row's joints shifted by a third.
      [
        { x: 0, y: 180 },
        { x: 2500, y: 180 },
      ],
      [
        { x: 400, y: 180 },
        { x: 400, y: 360 },
      ],
      [
        { x: 1600, y: 180 },
        { x: 1600, y: 360 },
      ],
    ]);

    const tall = floorPattern('wood', { widthMm: 360, lengthMm: 2500 });
    expect(tall.lines[2]).toEqual([
      { x: 180, y: 0 },
      { x: 180, y: 2500 },
    ]);
  });

  it('falls back to plain for unknown values', () => {
    expect(toFloorKind('wood')).toBe('wood');
    expect(toFloorKind('marble')).toBe('plain');
  });
});
