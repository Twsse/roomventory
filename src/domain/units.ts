/**
 * All lengths are stored as integer millimetres. These helpers convert to and from
 * what the user sees and types, in either metric or imperial.
 */

export type UnitSystem = 'metric' | 'imperial';

export const MM_PER_INCH = 25.4;
const MM_PER_FOOT = MM_PER_INCH * 12;

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** "185 cm", "92.5 cm" or `6′ 1″`, "10.5″". */
export function formatLength(mm: number, system: UnitSystem): string {
  if (system === 'metric') {
    return `${round(mm / 10, 1)} cm`;
  }
  const totalInches = round(mm / MM_PER_INCH, 1);
  const feet = Math.floor(totalInches / 12);
  const inches = round(totalInches - feet * 12, 1);
  if (feet === 0) return `${inches}″`;
  if (inches === 0) return `${feet}′`;
  return `${feet}′ ${inches}″`;
}

/** "200 × 90 cm" style pair, or "200 × 90 × 80 cm" with a third size (e.g. a height). */
export function formatDimensions(
  a: number,
  b: number,
  system: UnitSystem,
  c?: number | null,
): string {
  const sizes = c ? [a, b, c] : [a, b];
  if (system === 'metric') return `${sizes.map((mm) => round(mm / 10, 1)).join(' × ')} cm`;
  return sizes.map((mm) => formatLength(mm, system)).join(' × ');
}

const METRIC_FACTORS: Record<string, number> = { mm: 1, cm: 10, m: 1000 };

/**
 * Parses user input into millimetres. A bare number means cm (metric) or inches (imperial).
 * Metric accepts mm/cm/m suffixes; imperial accepts `5'10"`, `5ft 10in`, `70in`, `6'`.
 * Returns null for empty, invalid or negative input.
 */
export function parseLength(input: string, system: UnitSystem): number | null {
  const text = input.trim().toLowerCase().replace(',', '.');
  if (text === '') return null;

  if (system === 'metric') {
    const match = /^(\d+(?:\.\d+)?)\s*(mm|cm|m)?$/.exec(text);
    if (!match) return null;
    return Math.round(Number(match[1]) * METRIC_FACTORS[match[2] ?? 'cm']);
  }

  const match =
    /^(?:(\d+(?:\.\d+)?)\s*(?:'|′|ft|feet))?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|″|in|inch|inches)?)?$/.exec(
      text,
    );
  if (!match || (match[1] === undefined && match[2] === undefined)) return null;
  const feet = Number(match[1] ?? 0);
  const inches = Number(match[2] ?? 0);
  return Math.round(feet * MM_PER_FOOT + inches * MM_PER_INCH);
}

/** Text for a length input field: the formatted length, or '' when unknown. */
export function lengthText(mm: number | null, system: UnitSystem): string {
  return mm === null ? '' : formatLength(mm, system);
}

/**
 * Reads a length input field. Empty text means null. Unchanged text keeps the stored value
 * exactly, so saving without edits never shifts a measurement through display rounding.
 */
export function readLength(
  text: string,
  original: number | null,
  system: UnitSystem,
): { mm: number | null; valid: boolean } {
  if (text.trim() === '') return { mm: null, valid: true };
  if (text === lengthText(original, system)) return { mm: original, valid: true };
  const mm = parseLength(text, system);
  return { mm, valid: mm !== null };
}

/** Example input for length field hints. */
export function lengthHint(system: UnitSystem): string {
  return system === 'metric' ? 'e.g. 80 or 80 cm' : `e.g. 32 or 2' 8"`;
}
