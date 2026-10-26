import type { ListEntry } from '@/db/lists-repository';

/** The first few field values, e.g. "E27 · 8 W · 2700 K", for list rows. */
export function formatEntrySummary(entry: ListEntry, maxFields = 3): string {
  return entry.fields
    .slice(0, maxFields)
    .map((field) => field.value)
    .join(' · ');
}
