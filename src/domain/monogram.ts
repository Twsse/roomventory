/**
 * The letters on a name's tile: the first letters of the first two words, or the first
 * letter of a single word. "Smart home" → "SH", "Tech" → "T".
 */
export function monogram(name: string): string {
  const words = name
    .split(/[\s\-_/&+.,]+/)
    .map((word) => Array.from(word).find((char) => /[\p{L}\p{N}]/u.test(char)))
    .filter((char): char is string => char !== undefined);
  if (words.length === 0) return '?';
  return words.slice(0, 2).join('').toLocaleUpperCase();
}
