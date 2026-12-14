/**
 * @jest-environment node
 */
import { createItem, deleteItem, getItem } from './items-repository';
import { createEntry, createList, deleteList, getEntry } from './lists-repository';
import { migrate } from './migrations';
import { addPhoto, deletePhoto, listAllPhotoUris, listPhotos } from './photos-repository';
import { createTestDb } from './testing/test-db';

async function setup() {
  const db = createTestDb();
  await migrate(db);
  const itemId = await createItem(db, {
    roomId: null,
    name: 'Sofa',
    locationDetail: '',
    notes: '',
    tags: [],
    widthMm: null,
    depthMm: null,
    heightMm: null,
    canOverlap: false,
    floorCovering: false,
    pieceType: null,
    shape: 'rect',
    extraWidthMm: null,
    extraDepthMm: null,
  });
  const listId = await createList(db, 'Tech');
  const entryId = await createEntry(db, {
    listId,
    roomId: null,
    name: 'TV',
    notes: '',
    fields: [],
  });
  return { db, itemId, listId, entryId };
}

describe('photos repository', () => {
  it('adds photos in order per owner and deletes them', async () => {
    const { db, itemId, entryId } = await setup();
    const item = { kind: 'item', id: itemId } as const;
    const entry = { kind: 'entry', id: entryId } as const;
    const first = await addPhoto(db, item, 'photos/a.jpg');
    await addPhoto(db, item, 'photos/b.jpg');
    await addPhoto(db, entry, 'data:image/jpeg;base64,xyz');

    expect((await listPhotos(db, item)).map((p) => p.uri)).toEqual([
      'photos/a.jpg',
      'photos/b.jpg',
    ]);
    expect((await listPhotos(db, entry)).map((p) => p.uri)).toEqual(['data:image/jpeg;base64,xyz']);

    expect((await getItem(db, itemId))?.photoUri).toBe('photos/a.jpg');
    expect((await getEntry(db, entryId))?.photoUri).toBe('data:image/jpeg;base64,xyz');

    await deletePhoto(db, 'item', first);
    expect((await listPhotos(db, item)).map((p) => p.uri)).toEqual(['photos/b.jpg']);
    expect((await getItem(db, itemId))?.photoUri).toBe('photos/b.jpg');
    db.close();
  });

  it('drops photo rows with their owner, so their files show up as unreferenced', async () => {
    const { db, itemId, listId, entryId } = await setup();
    await addPhoto(db, { kind: 'item', id: itemId }, 'photos/sofa.jpg');
    await addPhoto(db, { kind: 'entry', id: entryId }, 'photos/tv.jpg');
    expect(await listAllPhotoUris(db)).toEqual(new Set(['photos/sofa.jpg', 'photos/tv.jpg']));

    await deleteItem(db, itemId);
    await deleteList(db, listId);
    expect(await listAllPhotoUris(db)).toEqual(new Set());
    db.close();
  });
});
