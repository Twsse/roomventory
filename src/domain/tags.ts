/**
 * Tags are entered as free text ("kitchen, Spare , kitchen") and stored as a single
 * comma-separated string with blanks and case-insensitive duplicates removed.
 */

export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of input.split(',')) {
    const tag = raw.trim().replace(/\s+/g, ' ');
    const key = tag.toLowerCase();
    if (tag === '' || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

export function serializeTags(tags: readonly string[]): string {
  return parseTags(tags.join(',')).join(',');
}

export function formatTags(stored: string): string {
  return parseTags(stored).join(', ');
}
