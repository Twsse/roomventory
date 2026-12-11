/**
 * Generic piece types for the planner. A type only changes how a piece's outline is drawn
 * (corners, fill weight, a back band, the front edge), so every piece is styled by the same
 * rules and "other" is a real style too. No icons or drawn details.
 */

export type PieceType = 'seating' | 'table' | 'bed' | 'storage' | 'decor' | 'other';

export const PIECE_TYPES: readonly PieceType[] = [
  'seating',
  'table',
  'bed',
  'storage',
  'decor',
  'other',
];

export const PIECE_TYPE_LABELS: Record<PieceType, string> = {
  seating: 'Seating',
  table: 'Table',
  bed: 'Bed',
  storage: 'Storage',
  decor: 'Decor',
  other: 'Other',
};

/** A stored type, or null for one that's unknown or not set (guessed from the name). */
export function toPieceType(value: string | null): PieceType | null {
  return value !== null && (PIECE_TYPES as readonly string[]).includes(value)
    ? (value as PieceType)
    : null;
}

/** The type a piece is drawn as: the one chosen, or else guessed from its name. */
export function resolvePieceType(chosen: PieceType | null | undefined, name: string): PieceType {
  return chosen ?? guessPieceType(name);
}

/** Whole names that mean something else than their last word (a TV bench is storage). */
const PHRASES: readonly [string, PieceType][] = [
  ['tv bench', 'storage'],
  ['tv stand', 'storage'],
  ['tv unit', 'storage'],
  ['shoe rack', 'storage'],
];

const WORDS: Record<string, PieceType> = {};
function add(type: PieceType, words: string) {
  for (const word of words.split(' ')) WORDS[word] = type;
}
add(
  'seating',
  'sofa couch chair armchair stool bench ottoman pouf pouffe loveseat sectional recliner seat settee',
);
add('table', 'table desk workbench workstation');
add('bed', 'bed crib cot bunk mattress daybed futon');
add(
  'storage',
  'wardrobe closet shelf shelves shelving bookcase bookshelf bookshelves cabinet cupboard dresser drawers chest sideboard credenza nightstand bureau armoire rack locker hutch',
);
add(
  'decor',
  'plant lamp rug mat carpet mirror vase art painting poster sculpture curtain curtains light',
);

/** Finds a word, also in the plural ("chairs", "benches"). */
function typeOfWord(word: string): PieceType | undefined {
  return WORDS[word] ?? WORDS[word.replace(/e?s$/, '')] ?? WORDS[word.replace(/s$/, '')];
}

/**
 * Guesses a piece's type from its name. The last known word wins, as English puts the
 * main noun last: a "sofa bed" is a bed, a "bedside table" a table, a "desk chair" seating.
 */
export function guessPieceType(name: string): PieceType {
  const lower = name.toLowerCase();
  for (const [phrase, type] of PHRASES) if (lower.includes(phrase)) return type;
  const words = lower.split(/[^\p{L}]+/u).filter(Boolean);
  for (let i = words.length - 1; i >= 0; i--) {
    const type = typeOfWord(words[i]);
    if (type) return type;
  }
  return 'other';
}

export type PieceStyle = {
  /** Corner radius in mm (rectangles only), at most half the shorter side. */
  cornerMm: number;
  /** Multiplies the height shading's fill strength: lighter tables, heavier storage. */
  fillWeight: number;
  /** Depth of a stronger band along the back edge (a backrest or headboard), or 0. */
  backBandMm: number;
  /** Whether the front edge is drawn thicker; pieces with a back band don't need it. */
  frontEdge: boolean;
  /** Multiplies the outline's stroke width. */
  strokeWeight: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** How a piece of this type and size is drawn. */
export function pieceStyle(
  type: PieceType,
  size: { widthMm: number; depthMm: number },
): PieceStyle {
  const shorter = Math.min(size.widthMm, size.depthMm);
  const corner = (mm: number) => Math.min(mm, shorter / 2);
  switch (type) {
    case 'seating':
      return {
        cornerMm: corner(80),
        fillWeight: 1,
        backBandMm: clamp(size.depthMm * 0.2, 60, 200),
        frontEdge: false,
        strokeWeight: 1,
      };
    case 'bed':
      return {
        cornerMm: corner(40),
        fillWeight: 0.85,
        backBandMm: clamp(size.depthMm * 0.06, 40, 100),
        frontEdge: false,
        strokeWeight: 1,
      };
    case 'table':
      return {
        cornerMm: corner(15),
        fillWeight: 0.6,
        backBandMm: 0,
        frontEdge: true,
        strokeWeight: 1,
      };
    case 'storage':
      return { cornerMm: 0, fillWeight: 1.3, backBandMm: 0, frontEdge: true, strokeWeight: 1.5 };
    case 'decor':
      return {
        // Small corners only: the shape picker decides whether a piece is round.
        cornerMm: corner(40),
        fillWeight: 0.6,
        backBandMm: 0,
        frontEdge: false,
        strokeWeight: 0.75,
      };
    case 'other':
      return { cornerMm: 0, fillWeight: 1, backBandMm: 0, frontEdge: true, strokeWeight: 1 };
  }
}
