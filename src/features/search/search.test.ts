import type { Item } from '@/db/items-repository';
import type { ListEntry } from '@/db/lists-repository';

import { matchesQuery, searchHome } from './search';

function item(overrides: Partial<Item>): Item {
  return {
    id: 1,
    roomId: null,
    roomName: null,
    roomColor: null,
    category: 'general',
    name: 'Item',
    locationDetail: '',
    notes: '',
    tags: [],
    widthMm: null,
    depthMm: null,
    heightMm: null,
    canOverlap: false,
    floorCovering: false,
    onTop: false,
    pieceType: null,
    shape: 'rect',
    extraWidthMm: null,
    extraDepthMm: null,
    photoUri: null,
    ...overrides,
  };
}

function entry(overrides: Partial<ListEntry>): ListEntry {
  return {
    id: 1,
    listId: 1,
    listName: 'Tech',
    listColor: 'sage',
    roomId: null,
    roomName: null,
    roomColor: null,
    name: 'Entry',
    notes: '',
    fields: [],
    photoUri: null,
    ...overrides,
  };
}

const items = [
  item({ id: 1, name: 'Sofa', roomId: 10, roomName: 'Stue', tags: ['grey'] }),
  item({ id: 2, name: 'Bookshelf', locationDetail: 'Behind the door', roomId: 11 }),
];
const entries = [
  entry({
    id: 1,
    name: 'TV',
    roomId: 10,
    roomName: 'Stue',
    fields: [{ label: 'Model', value: 'LG C3' }],
  }),
  entry({
    id: 2,
    listId: 2,
    listName: 'Lightbulbs',
    name: 'Hall ceiling',
    fields: [{ label: 'Base', value: 'E27' }],
  }),
];

const ids = (results: ReturnType<typeof searchHome>) =>
  results.map((r) => (r.kind === 'furniture' ? `f${r.item.id}` : `e${r.entry.id}`));

describe('matchesQuery', () => {
  it('needs every word, in any field, ignoring case (also beyond ASCII)', () => {
    expect(matchesQuery(['Hall ceiling', 'E27'], 'e27 HALL')).toBe(true);
    expect(matchesQuery(['Hall ceiling'], 'hall e14')).toBe(false);
    expect(matchesQuery(['Ørsta'], 'ørs')).toBe(true);
    expect(matchesQuery(['ØRSTA'], 'ørsta')).toBe(true);
    expect(matchesQuery(['anything'], '   ')).toBe(true);
  });
});

describe('searchHome', () => {
  const all = { query: '', scope: 'all', room: 'all' } as const;

  it('returns everything for an empty search, furniture first', () => {
    expect(ids(searchHome(items, entries, all))).toEqual(['f1', 'f2', 'e1', 'e2']);
  });

  it('matches names, tags, location, room names, list names and field values', () => {
    expect(ids(searchHome(items, entries, { ...all, query: 'grey' }))).toEqual(['f1']);
    expect(ids(searchHome(items, entries, { ...all, query: 'door' }))).toEqual(['f2']);
    expect(ids(searchHome(items, entries, { ...all, query: 'stue' }))).toEqual(['f1', 'e1']);
    expect(ids(searchHome(items, entries, { ...all, query: 'lightbulbs' }))).toEqual(['e2']);
    expect(ids(searchHome(items, entries, { ...all, query: 'lg c3' }))).toEqual(['e1']);
  });

  it('filters by scope and room', () => {
    expect(ids(searchHome(items, entries, { ...all, scope: 'furniture' }))).toEqual(['f1', 'f2']);
    expect(ids(searchHome(items, entries, { ...all, scope: { listId: 2 } }))).toEqual(['e2']);
    expect(ids(searchHome(items, entries, { ...all, room: 10 }))).toEqual(['f1', 'e1']);
    expect(ids(searchHome(items, entries, { ...all, scope: { listId: 1 }, room: 11 }))).toEqual([]);
  });
});
