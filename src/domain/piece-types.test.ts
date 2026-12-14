import {
  guessPieceType,
  PIECE_TYPES,
  pieceStyle,
  resolvePieceType,
  toPieceType,
} from './piece-types';

describe('guessPieceType', () => {
  it.each([
    ['Sofa', 'seating'],
    ['Dining chairs', 'seating'],
    ['Benches', 'seating'],
    ['Coffee table', 'table'],
    ['Tables', 'table'],
    ['Bedside table', 'table'],
    ['Sofa bed', 'bed'],
    ['Desk chair', 'seating'],
    ['Wardrobe', 'storage'],
    ['Bookshelves', 'storage'],
    ['TV bench', 'storage'],
    ['Floor lamp', 'decor'],
    ['Rug', 'decor'],
    ['Piano', 'other'],
    ['', 'other'],
  ])('%s is %s', (name, type) => {
    expect(guessPieceType(name)).toBe(type);
  });
});

describe('pieceStyle', () => {
  const sofa = { widthMm: 2000, depthMm: 900 };

  it('gives every type a style, marking the front or the back', () => {
    for (const type of PIECE_TYPES) {
      const style = pieceStyle(type, sofa);
      expect(style.frontEdge || style.backBandMm > 0 || type === 'decor').toBe(true);
    }
  });

  it('keeps corners within half the shorter side', () => {
    expect(pieceStyle('seating', { widthMm: 100, depthMm: 100 }).cornerMm).toBe(50);
    // A square rug stays square; only the shape picker makes pieces round.
    expect(pieceStyle('decor', { widthMm: 2000, depthMm: 2000 }).cornerMm).toBe(40);
  });

  it('gives decor a soft edge and an inner outline, sized with the piece', () => {
    expect(pieceStyle('decor', { widthMm: 400, depthMm: 400 })).toMatchObject({
      lobes: 8,
      insetMm: 80,
    });
    expect(pieceStyle('decor', { widthMm: 100, depthMm: 100 })).toMatchObject({
      lobes: 7,
      insetMm: 25,
    });
    expect(pieceStyle('table', sofa)).toMatchObject({ lobes: 0, insetMm: 0 });
  });

  it('sizes the back band with the piece, within limits', () => {
    expect(pieceStyle('seating', sofa).backBandMm).toBe(180);
    expect(pieceStyle('seating', { widthMm: 500, depthMm: 200 }).backBandMm).toBe(60);
    expect(pieceStyle('bed', { widthMm: 1600, depthMm: 2000 }).backBandMm).toBe(100);
  });
});

describe('stored types', () => {
  it('reads known types and treats anything else as not set', () => {
    expect(toPieceType('bed')).toBe('bed');
    expect(toPieceType('throne')).toBeNull();
    expect(toPieceType(null)).toBeNull();
  });

  it('uses the chosen type, or else guesses from the name', () => {
    expect(resolvePieceType('storage', 'TV bench')).toBe('storage');
    expect(resolvePieceType('seating', 'Bed')).toBe('seating');
    expect(resolvePieceType(null, 'Bed')).toBe('bed');
  });
});
