import type { Item } from '@/db/items-repository';
import type { ListEntry } from '@/db/lists-repository';

/**
 * Search runs in JavaScript over everything loaded from the database: a home inventory is
 * small, and this gives case-insensitive matching for all languages (SQLite's LIKE only
 * folds ASCII, so "Ø" would not match "ø").
 */

export type SearchScope = 'all' | 'furniture' | { listId: number };

export type SearchFilter = {
  query: string;
  scope: SearchScope;
  /** 'all', or a room id. */
  room: 'all' | number;
};

export type SearchResult = { kind: 'furniture'; item: Item } | { kind: 'entry'; entry: ListEntry };

function normalize(text: string): string {
  return text.toLocaleLowerCase();
}

/** True when every word of `query` appears somewhere in `texts`. An empty query matches. */
export function matchesQuery(texts: readonly string[], query: string): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const haystack = normalize(texts.join('\n'));
  return words.every((word) => haystack.includes(word));
}

function itemTexts(item: Item): string[] {
  return [item.name, item.notes, item.locationDetail, item.roomName ?? '', ...item.tags];
}

function entryTexts(entry: ListEntry): string[] {
  return [
    entry.name,
    entry.notes,
    entry.listName,
    entry.roomName ?? '',
    ...entry.fields.flatMap((field) => [field.label, field.value]),
  ];
}

/** Furniture and list entries matching the filter, furniture first, each sorted by name. */
export function searchHome(
  items: readonly Item[],
  entries: readonly ListEntry[],
  filter: SearchFilter,
): SearchResult[] {
  const { query, scope, room } = filter;
  const inRoom = (roomId: number | null) => room === 'all' || roomId === room;

  const furniture: SearchResult[] =
    scope === 'all' || scope === 'furniture'
      ? items
          .filter((item) => inRoom(item.roomId) && matchesQuery(itemTexts(item), query))
          .map((item) => ({ kind: 'furniture', item }))
      : [];

  const listEntries: SearchResult[] =
    scope === 'furniture'
      ? []
      : entries
          .filter(
            (entry) =>
              (scope === 'all' || entry.listId === scope.listId) &&
              inRoom(entry.roomId) &&
              matchesQuery(entryTexts(entry), query),
          )
          .map((entry) => ({ kind: 'entry', entry }));

  return [...furniture, ...listEntries];
}
