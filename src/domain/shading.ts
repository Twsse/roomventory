/**
 * Height shading for planner pieces: taller furniture is filled a little stronger and casts
 * a small shadow, so a wardrobe reads heavier than a bench and a rug lies flat. Applied to
 * every piece; one without a height is shaded like ordinary furniture.
 */

/** From this height up, a piece gets the strongest shading (a tall wardrobe). */
export const FULL_SHADE_HEIGHT_MM = 2000;

/** Pieces without a height are shaded as if they were this tall (table height). */
export const DEFAULT_SHADE_HEIGHT_MM = 750;

/** Below this a piece lies flat (rugs, mats) and casts no shadow. */
export const FLAT_HEIGHT_MM = 100;

/** Shadow offset in pixels for the tallest pieces in the editor. */
export const MAX_SHADOW_PX = 8;

/** How tall the piece is on a 0–1 scale. */
export function heightLevel(heightMm: number | null): number {
  const height = heightMm && heightMm > 0 ? heightMm : DEFAULT_SHADE_HEIGHT_MM;
  return Math.min(height / FULL_SHADE_HEIGHT_MM, 1);
}

/**
 * The piece's fill opacity and shadow offset (in pixels, at editor size): 0.4 for a rug
 * up to 0.75 for a wardrobe, plus 0.15 when selected (at most 0.9, so the label stays
 * readable); shadows up to MAX_SHADOW_PX, in half pixels. `fillWeight` (from the piece
 * type) scales the height part of the fill.
 */
export function pieceShade(
  heightMm: number | null,
  selected: boolean,
  fillWeight = 1,
): { fillOpacity: number; shadowPx: number } {
  const level = heightLevel(heightMm);
  const flat = heightMm !== null && heightMm > 0 && heightMm < FLAT_HEIGHT_MM;
  return {
    fillOpacity:
      Math.round(Math.min(0.4 + 0.35 * level * fillWeight + (selected ? 0.15 : 0), 0.9) * 100) /
      100,
    shadowPx: flat ? 0 : Math.round(level * MAX_SHADOW_PX * 2) / 2,
  };
}
