/**
 * @jest-environment node
 */
import {
  createEntry,
  createList,
  deleteEntry,
  deleteList,
  getEntry,
  getList,
  getListFieldLabels,
  listEntries,
  listLists,
  renameList,
  setListColor,
  updateEntry,
  type ListEntryInput,
} from './lists-repository';
import { migrate } from './migrations';
import { createRoom, deleteRoom } from './rooms-repository';
import { createTestDb } from './testing/test-db';

async function setup() {
  const db = createTestDb();
  await migrate(db);
  return db;
}

function entry(listId: number, overrides: Partial<ListEntryInput> = {}): ListEntryInput {
  return { listId, roomId: null, name: 'Entry', notes: '', fields: [], ...overrides };
}

describe('lists repository', () => {
  it('creates, renames and lists lists by name with entry counts', async () => {
    const db = await setup();
    const tech = await createList(db, ' Tech ');
    const bulbs = await createList(db, 'bulbs');
    await createEntry(db, entry(tech));
    await renameList(db, bulbs, 'Lightbulbs');

    expect(await getList(db, tech)).toEqual({
      id: tech,
      name: 'Tech',
      color: 'terracotta',
    });
    expect(await listLists(db)).toEqual([
      { id: bulbs, name: 'Lightbulbs', color: 'ochre', entryCount: 0 },
      { id: tech, name: 'Tech', color: 'terracotta', entryCount: 1 },
    ]);

    await setListColor(db, tech, 'plum');
    expect(await getList(db, tech)).toMatchObject({ color: 'plum' });
    await expect(createList(db, ' ')).rejects.toThrow(/empty/);
    await expect(renameList(db, tech, '')).rejects.toThrow(/empty/);
    db.close();
  });

  it('returns null for lists and entries that do not exist', async () => {
    const db = await setup();
    expect(await getList(db, 404)).toBeNull();
    expect(await getEntry(db, 404)).toBeNull();
    expect(await listEntries(db, { listId: 404 })).toEqual([]);
    db.close();
  });

  it('round-trips entries with cleaned fields', async () => {
    const db = await setup();
    const list = await createList(db, 'Tech');
    const room = await createRoom(db, 'Living room');
    const id = await createEntry(
      db,
      entry(list, {
        roomId: room,
        name: ' TV ',
        notes: 'Bought 2024',
        fields: [
          { label: 'Model', value: 'LG C3 55"' },
          { label: 'HDMI ports', value: '' },
        ],
      }),
    );

    expect(await getEntry(db, id)).toEqual({
      id,
      listId: list,
      listName: 'Tech',
      listColor: 'terracotta',
      roomId: room,
      roomName: 'Living room',
      roomColor: 'terracotta',
      name: 'TV',
      notes: 'Bought 2024',
      fields: [{ label: 'Model', value: 'LG C3 55"' }],
      photoUri: null,
    });
    db.close();
  });

  it('filters entries by list and room, updates and deletes', async () => {
    const db = await setup();
    const tech = await createList(db, 'Tech');
    const bulbs = await createList(db, 'Lightbulbs');
    const hall = await createRoom(db, 'Hall');
    const tv = await createEntry(db, entry(tech, { name: 'TV' }));
    const bulb = await createEntry(db, entry(bulbs, { name: 'Ceiling', roomId: hall }));

    await updateEntry(db, tv, entry(bulbs, { name: 'Lamp', roomId: hall }));
    expect((await listEntries(db, { listId: bulbs })).map((e) => e.name)).toEqual([
      'Ceiling',
      'Lamp',
    ]);
    expect((await listEntries(db, { listId: tech })).length).toBe(0);
    expect((await listEntries(db, { roomId: hall })).length).toBe(2);

    await deleteEntry(db, bulb);
    expect((await listEntries(db)).map((e) => e.id)).toEqual([tv]);
    db.close();
  });

  it('suggests field labels used in a list', async () => {
    const db = await setup();
    const bulbs = await createList(db, 'Lightbulbs');
    await createEntry(db, entry(bulbs, { fields: [{ label: 'Base', value: 'E27' }] }));
    await createEntry(
      db,
      entry(bulbs, {
        fields: [
          { label: 'Wattage', value: '8 W' },
          { label: 'Base', value: 'GU10' },
        ],
      }),
    );
    expect(await getListFieldLabels(db, bulbs)).toEqual(['Base', 'Wattage']);
    db.close();
  });

  it('deletes entries with their list and keeps them when their room goes', async () => {
    const db = await setup();
    const list = await createList(db, 'Shoes');
    const room = await createRoom(db, 'Hall');
    const id = await createEntry(db, entry(list, { roomId: room }));

    await deleteRoom(db, room);
    expect((await getEntry(db, id))?.roomId).toBeNull();

    await deleteList(db, list);
    expect(await getEntry(db, id)).toBeNull();
    db.close();
  });
});
