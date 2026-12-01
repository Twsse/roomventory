/**
 * Named accent colours for rooms (and later lists and pieces). Only the name is
 * stored; the actual colour values live in the UI theme, per light/dark mode.
 */
export const accentNames = [
  'terracotta',
  'ochre',
  'sage',
  'teal',
  'blue',
  'plum',
  'rose',
  'walnut',
] as const;

export type AccentName = (typeof accentNames)[number];

export const defaultAccent: AccentName = 'sage';

export function isAccentName(value: unknown): value is AccentName {
  return typeof value === 'string' && (accentNames as readonly string[]).includes(value);
}

/** Reads a stored colour name, falling back to the default for unknown values. */
export function toAccentName(value: unknown): AccentName {
  return isAccentName(value) ? value : defaultAccent;
}

/** The least-used accent among `used`, earliest in the list on ties, so new rooms vary. */
export function nextAccent(used: readonly string[]): AccentName {
  const counts = new Map<string, number>();
  for (const name of used) counts.set(name, (counts.get(name) ?? 0) + 1);
  let best: AccentName = accentNames[0];
  for (const name of accentNames) {
    if ((counts.get(name) ?? 0) < (counts.get(best) ?? 0)) best = name;
  }
  return best;
}

export function accentLabel(name: AccentName): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
