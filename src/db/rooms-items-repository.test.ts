/**
 * @jest-environment node
 */
import {
  createItem,
  deleteItem,
  getItem,
  listItems,
  updateItem,
  type ItemInput,
} from './items-repository';
import { migrate } from './migrations';
import {
  createRoom,
  deleteRoom,
  getRoom,
  listRooms,
  renameRoom,
  setRoomColor,
  setRoomFloor,
} from './rooms-repository';
import { createTestDb } from './testing/test-db';

async function setup() {
  const db = createTestDb();
  await migrate(db);
  return db;
}

const blankItem: ItemInput = {
  roomId: null,
  name: 'Item',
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
};

describe('rooms repository', () => {
  it('gives new rooms different colours and lets you change them', async () => {
    const db = await setup();
    const hall = await createRoom(db, 'Hall');
    const kitchen = await createRoom(db, 'Kitchen');
    expect((await getRoom(db, hall))?.color).toBe('terracotta');
    expect((await getRoom(db, kitchen))?.color).toBe('ochre');

    await setRoomColor(db, hall, 'teal');
    const item = await createItem(db, { ...blankItem, roomId: hall });
    expect((await getItem(db, item))?.roomColor).toBe('teal');
    expect((await createRoom(db, 'Bath').then((id) => getRoom(db, id)))?.color).toBe('terracotta');
    db.close();
  });

  it('starts rooms on a plain floor and saves a chosen one', async () => {
    const db = await setup();
    const hall = await createRoom(db, 'Hall');
    expect((await getRoom(db, hall))?.floor).toBe('plain');
    await setRoomFloor(db, hall, 'wood');
    expect((await getRoom(db, hall))?.floor).toBe('wood');
    expect((await listRooms(db))[0].floor).toBe('wood');
    db.close();
  });

  it('creates, renames and lists rooms by name with item counts', async () => {
    const db = await setup();
    const office = await createRoom(db, '  Office ');
    const bedroom = await createRoom(db, 'bedroom');
    await createItem(db, { ...blankItem, roomId: office });
    await renameRoom(db, bedroom, 'Bedroom');

    expect((await getRoom(db, office))?.name).toBe('Office');
    expect(
      (await listRooms(db)).map((room) => ({ name: room.name, count: room.itemCount })),
    ).toEqual([
      { name: 'Bedroom', count: 0 },
      { name: 'Office', count: 1 },
    ]);
    db.close();
  });

  it('rejects empty names', async () => {
    const db = await setup();
    await expect(createRoom(db, '   ')).rejects.toThrow(/empty/);
    const room = await createRoom(db, 'Hall');
    await expect(renameRoom(db, room, '')).rejects.toThrow(/empty/);
    expect((await getRoom(db, room))?.name).toBe('Hall');
    db.close();
  });

  it('returns null for rooms and items that do not exist', async () => {
    const db = await setup();
    expect(await getRoom(db, 404)).toBeNull();
    expect(await getItem(db, 404)).toBeNull();
    expect(await listItems(db, { roomId: 404 })).toEqual([]);
    db.close();
  });

  it('keeps items when their room is deleted', async () => {
    const db = await setup();
    const room = await createRoom(db, 'Garage');
    const item = await createItem(db, { ...blankItem, roomId: room });
    await deleteRoom(db, room);

    expect(await getRoom(db, room)).toBeNull();
    expect((await getItem(db, item))?.roomId).toBeNull();
    db.close();
  });
});

describe('items repository', () => {
  it('round-trips all editable fields', async () => {
    const db = await setup();
    const room = await createRoom(db, 'Hall');
    const input: ItemInput = {
      roomId: room,
      name: ' Shoe rack ',
      locationDetail: 'By the door',
      notes: 'IKEA',
      tags: ['storage', 'Storage', 'shoes'],
      widthMm: 800,
      depthMm: 300,
      heightMm: null,
      canOverlap: false,
      floorCovering: false,
      onTop: true,
      pieceType: null,
      shape: 'rect',
      extraWidthMm: null,
      extraDepthMm: null,
    };
    const id = await createItem(db, input);

    expect(await getItem(db, id)).toEqual({
      id,
      roomId: room,
      roomName: 'Hall',
      roomColor: 'terracotta',
      category: 'general',
      name: 'Shoe rack',
      locationDetail: 'By the door',
      notes: 'IKEA',
      tags: ['storage', 'shoes'],
      widthMm: 800,
      depthMm: 300,
      heightMm: null,
      canOverlap: false,
      floorCovering: false,
      onTop: true,
      pieceType: null,
      shape: 'rect',
      extraWidthMm: null,
      extraDepthMm: null,
      photoUri: null,
    });
    db.close();
  });

  it('updates, filters by room and deletes', async () => {
    const db = await setup();
    const room = await createRoom(db, 'Kitchen');
    const a = await createItem(db, { ...blankItem, name: 'Kettle' });
    const b = await createItem(db, { ...blankItem, name: 'apron', roomId: room });
    await updateItem(db, a, { ...blankItem, name: 'Kettle', roomId: room, heightMm: 250 });

    expect((await listItems(db)).map((item) => item.name)).toEqual(['apron', 'Kettle']);
    expect((await listItems(db, { roomId: room })).length).toBe(2);
    expect((await getItem(db, a))?.heightMm).toBe(250);

    await deleteItem(db, b);
    expect((await listItems(db)).map((item) => item.id)).toEqual([a]);
    db.close();
  });

  it('rejects empty names and invalid measurements', async () => {
    const db = await setup();
    await expect(createItem(db, { ...blankItem, name: ' ' })).rejects.toThrow(/empty/);
    await expect(createItem(db, { ...blankItem, widthMm: -1 })).rejects.toThrow(/millimetres/);
    await expect(createItem(db, { ...blankItem, widthMm: 1.5 })).rejects.toThrow(/millimetres/);
    db.close();
  });
});
