/**
 * Free-form "label: value" fields on list entries, e.g. { label: 'Base', value: 'E27' }.
 * Stored as an ordered JSON array in `list_entries.fields`.
 */

export type EntryField = { label: string; value: string };

/** Trims fields and drops any without a label or value (e.g. unused suggested labels). */
export function cleanFields(fields: readonly EntryField[]): EntryField[] {
  return fields
    .map((field) => ({ label: field.label.trim(), value: field.value.trim() }))
    .filter((field) => field.label !== '' && field.value !== '');
}

/** Parses stored JSON, ignoring anything that is not a list of string label/value pairs. */
export function parseStoredFields(json: string): EntryField[] {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return cleanFields(
    raw.filter(
      (field): field is EntryField =>
        typeof field?.label === 'string' && typeof field?.value === 'string',
    ),
  );
}

/**
 * Labels already used in a list, most used first (ties keep first-seen order), so a new
 * entry can start with the same fields as its siblings.
 */
export function suggestedLabels(entries: readonly (readonly EntryField[])[]): string[] {
  const counts = new Map<string, { label: string; count: number; order: number }>();
  for (const fields of entries) {
    const seenInEntry = new Set<string>();
    for (const { label } of fields) {
      const key = label.trim().toLowerCase();
      if (key === '' || seenInEntry.has(key)) continue;
      seenInEntry.add(key);
      const current = counts.get(key);
      if (current) current.count++;
      else counts.set(key, { label: label.trim(), count: 1, order: counts.size });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .map((entry) => entry.label);
}
