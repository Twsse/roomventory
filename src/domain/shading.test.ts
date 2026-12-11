import { heightLevel, pieceShade } from './shading';

describe('pieceShade', () => {
  it('shades taller pieces stronger, with a bigger shadow', () => {
    const rug = pieceShade(10, false);
    const bench = pieceShade(450, false);
    const wardrobe = pieceShade(2100, false);
    expect(rug).toEqual({ fillOpacity: 0.4, shadowPx: 0 });
    expect(bench.fillOpacity).toBeGreaterThan(rug.fillOpacity);
    expect(wardrobe).toEqual({ fillOpacity: 0.75, shadowPx: 8 });
    expect(bench.shadowPx).toBeLessThan(wardrobe.shadowPx);
  });

  it('treats an unknown height like ordinary furniture', () => {
    expect(heightLevel(null)).toBe(heightLevel(750));
    expect(heightLevel(0)).toBe(heightLevel(750));
    expect(pieceShade(null, false)).toEqual(pieceShade(750, false));
  });

  it('fills selected pieces stronger', () => {
    expect(pieceShade(750, true).fillOpacity).toBeCloseTo(
      pieceShade(750, false).fillOpacity + 0.15,
    );
    expect(pieceShade(2100, true, 1.3).fillOpacity).toBe(0.9);
  });
});
