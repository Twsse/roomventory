/**
 * @jest-environment node
 */
import {
  addPiece,
  createLayout,
  deleteLayout,
  deletePiece,
  duplicateLayout,
  getLayout,
  listAllLayoutsWithPieces,
  listItemPlacements,
  listLayouts,
  listPieces,
  renameLayout,
  savePieceAsItem,
  setStackOrders,
  updatePiece,
  type PieceInput,
} from './layouts-repository';
import {
  createItem,
  deleteItem,
  getItem,
  setItemPlanOptions,
  updateItem,
  type ItemInput,
} from './items-repository';
import { migrate } from './migrations';
import { createRoom, deleteRoom, getRoom, setRoomSize } from './rooms-repository';
import { createTestDb } from './testing/test-db';

async function setup() {
  const db = createTestDb();
  await migrate(db);
  const room = await createRoom(db, 'Living room');
  return { db, room };
}

const sofa: PieceInput = {
  itemId: null,
  label: 'Sofa',
  widthMm: 2000,
  depthMm: 900,
  xMm: 1500,
  yMm: 600,
  rotationDeg: 0,
};

describe('room size', () => {
  it('stores and clears the size', async () => {
    const { db, room } = await setup();
    await setRoomSize(db, room, 3500, 4200);
    expect(await getRoom(db, room)).toMatchObject({ widthMm: 3500, lengthMm: 4200 });
    await setRoomSize(db, room, null, null);
    expect(await getRoom(db, room)).toMatchObject({ widthMm: null, lengthMm: null });
    db.close();
  });

  it('rejects zero and fractional sizes', async () => {
    const { db, room } = await setup();
    await expect(setRoomSize(db, room, 0, 4000)).rejects.toThrow(/positive/);
    await expect(setRoomSize(db, room, 3000, 1.5)).rejects.toThrow(/positive/);
    db.close();
  });
});

describe('layouts repository', () => {
  it('creates, renames and lists layouts with piece counts', async () => {
    const { db, room } = await setup();
    const a = await createLayout(db, room, ' Sofa by window ');
    const b = await createLayout(db, room, 'b');
    await addPiece(db, a, sofa);
    await renameLayout(db, b, 'Alternative');

    expect(await getLayout(db, a)).toEqual({ id: a, roomId: room, name: 'Sofa by window' });
    expect((await listLayouts(db, room)).map((layout) => [layout.name, layout.pieceCount])).toEqual(
      [
        ['Alternative', 0],
        ['Sofa by window', 1],
      ],
    );
    await expect(renameLayout(db, a, ' ')).rejects.toThrow(/empty/);
    db.close();
  });

  it('duplicates a layout with its pieces', async () => {
    const { db, room } = await setup();
    const original = await createLayout(db, room, 'Plan');
    await addPiece(db, original, sofa);
    await addPiece(db, original, {
      ...sofa,
      label: 'Rug',
      rotationDeg: 15,
      color: 'teal',
      canOverlap: true,
      floorCovering: true,
      onTop: true,
      stackOrder: 3,
      pieceType: 'decor',
      shape: 'l-left',
      extraWidthMm: 800,
      extraDepthMm: 600,
    });

    const copy = await duplicateLayout(db, original);
    expect((await getLayout(db, copy))?.name).toBe('Plan copy');
    const strip = ({ id: _id, layoutId: _layoutId, ...rest }: { id: number; layoutId: number }) =>
      rest;
    expect((await listPieces(db, copy)).map(strip)).toEqual(
      (await listPieces(db, original)).map(strip),
    );
    db.close();
  });

  it('saves stacking orders for the layout only', async () => {
    const { db, room } = await setup();
    const layout = await createLayout(db, room, 'Plan');
    const other = await createLayout(db, room, 'Other');
    const first = await addPiece(db, layout, sofa);
    const second = await addPiece(db, layout, sofa);
    const elsewhere = await addPiece(db, other, sofa);

    await setStackOrders(
      db,
      layout,
      new Map([
        [first, 1],
        [second, 0],
        [elsewhere, 5],
      ]),
    );
    expect((await listPieces(db, layout)).map((p) => [p.id, p.stackOrder])).toEqual([
      [first, 1],
      [second, 0],
    ]);
    expect((await listPieces(db, other))[0].stackOrder).toBe(0);
    db.close();
  });

  it('adds, updates and deletes pieces', async () => {
    const { db, room } = await setup();
    const layout = await createLayout(db, room, 'Plan');
    const id = await addPiece(db, layout, { ...sofa, label: ' Sofa ' });
    const [piece] = await listPieces(db, layout);
    expect(piece).toEqual({
      ...sofa,
      id,
      layoutId: layout,
      color: null,
      canOverlap: false,
      floorCovering: false,
      onTop: false,
      pieceType: null,
      stackOrder: 0,
      shape: 'rect',
      extraWidthMm: null,
      extraDepthMm: null,
      heightMm: null,
    });

    await updatePiece(db, { ...piece, xMm: 200, yMm: 300, rotationDeg: 90 });
    expect((await listPieces(db, layout))[0]).toMatchObject({
      xMm: 200,
      yMm: 300,
      rotationDeg: 90,
    });

    await deletePiece(db, piece);
    expect(await listPieces(db, layout)).toEqual([]);
    db.close();
  });

  it('stores, changes and clears a piece colour', async () => {
    const { db, room } = await setup();
    const layout = await createLayout(db, room, 'Plan');
    await addPiece(db, layout, { ...sofa, color: 'plum' });
    const [piece] = await listPieces(db, layout);
    expect(piece.color).toBe('plum');

    await updatePiece(db, { ...piece, color: 'ochre' });
    expect((await listPieces(db, layout))[0].color).toBe('ochre');
    await updatePiece(db, { ...piece, color: null });
    expect((await listPieces(db, layout))[0].color).toBeNull();
    db.close();
  });

  it('validates pieces', async () => {
    const { db, room } = await setup();
    const layout = await createLayout(db, room, 'Plan');
    await expect(addPiece(db, layout, { ...sofa, label: '' })).rejects.toThrow(/empty/);
    await expect(addPiece(db, layout, { ...sofa, widthMm: 0 })).rejects.toThrow(/size/);
    await expect(addPiece(db, layout, { ...sofa, xMm: 1.5 })).rejects.toThrow(/position/);
    await expect(addPiece(db, layout, { ...sofa, rotationDeg: NaN })).rejects.toThrow(/rotation/);
    await expect(addPiece(db, layout, { ...sofa, stackOrder: 0.5 })).rejects.toThrow(/Stack/);
    expect(await listPieces(db, layout)).toEqual([]);
    db.close();
  });

  it('returns nothing for a missing layout and refuses to duplicate it', async () => {
    const { db } = await setup();
    expect(await getLayout(db, 404)).toBeNull();
    expect(await listPieces(db, 404)).toEqual([]);
    await expect(duplicateLayout(db, 404)).rejects.toThrow(/not found/);
    db.close();
  });

  it('deletes layouts with their pieces, also when the room goes', async () => {
    const { db, room } = await setup();
    const a = await createLayout(db, room, 'A');
    const b = await createLayout(db, room, 'B');
    await addPiece(db, a, sofa);
    await addPiece(db, b, sofa);

    await deleteLayout(db, a);
    expect(await getLayout(db, a)).toBeNull();
    expect(await listPieces(db, a)).toEqual([]);

    await deleteRoom(db, room);
    expect(await getLayout(db, b)).toBeNull();
    expect(await listPieces(db, b)).toEqual([]);
    db.close();
  });

  it('lists every layout with its pieces', async () => {
    const { db, room } = await setup();
    const other = await createRoom(db, 'Office');
    const a = await createLayout(db, room, 'A');
    const b = await createLayout(db, other, 'B');
    await addPiece(db, a, sofa);
    await addPiece(db, a, { ...sofa, label: 'Table' });

    const all = await listAllLayoutsWithPieces(db);
    expect(all.map((layout) => [layout.id, layout.roomId, layout.pieces.length])).toEqual([
      [a, room, 2],
      [b, other, 0],
    ]);
    expect(all[0].pieces.map((piece) => piece.label)).toEqual(['Sofa', 'Table']);
    db.close();
  });
});

describe('furniture in layouts', () => {
  const desk: ItemInput = {
    roomId: null,
    name: 'Desk',
    locationDetail: '',
    notes: '',
    tags: [],
    widthMm: 1200,
    depthMm: 600,
    heightMm: 750,
    canOverlap: false,
    floorCovering: false,
    pieceType: null,
    shape: 'rect',
    extraWidthMm: null,
    extraDepthMm: null,
  };

  it('updates placed pieces when the item changes', async () => {
    const { db, room } = await setup();
    const item = await createItem(db, desk);
    const layout = await createLayout(db, room, 'Plan');
    await addPiece(db, layout, { ...sofa, itemId: item, label: 'Desk', widthMm: 1200 });
    await addPiece(db, layout, sofa);

    await updateItem(db, item, {
      ...desk,
      name: 'Standing desk',
      widthMm: 1400,
      canOverlap: true,
      shape: 'l-right',
      extraWidthMm: 500,
      extraDepthMm: 600,
    });
    const [placed, other] = await listPieces(db, layout);
    expect(placed).toMatchObject({
      label: 'Standing desk',
      widthMm: 1400,
      depthMm: 600,
      canOverlap: true,
      shape: 'l-right',
      extraWidthMm: 500,
      extraDepthMm: 600,
    });
    expect(other).toMatchObject({ label: 'Sofa', widthMm: 2000, canOverlap: false, shape: 'rect' });

    expect(placed.heightMm).toBe(750);
    expect(other.heightMm).toBeNull();

    // An unknown size keeps the piece's last known size.
    await updateItem(db, item, { ...desk, widthMm: null, depthMm: 0 });
    expect((await listPieces(db, layout))[0]).toMatchObject({ widthMm: 1400, depthMm: 600 });
    db.close();
  });

  it('copies the item height to its pieces, and clears it with the item', async () => {
    const { db, room } = await setup();
    const item = await createItem(db, desk);
    const layout = await createLayout(db, room, 'Plan');
    await addPiece(db, layout, { ...sofa, itemId: item, heightMm: 750 });
    await updateItem(db, item, { ...desk, heightMm: 1100 });
    expect((await listPieces(db, layout))[0].heightMm).toBe(1100);
    await updateItem(db, item, { ...desk, heightMm: null });
    expect((await listPieces(db, layout))[0].heightMm).toBeNull();
    const copy = await duplicateLayout(db, layout);
    await updateItem(db, item, { ...desk, heightMm: 900 });
    expect((await listPieces(db, copy))[0].heightMm).toBe(900);
    db.close();
  });

  it('keeps a one-off piece height and rejects a bad one', async () => {
    const { db, room } = await setup();
    const layout = await createLayout(db, room, 'Plan');
    const id = await addPiece(db, layout, { ...sofa, heightMm: 850 });
    const [piece] = await listPieces(db, layout);
    expect(piece).toMatchObject({ id, heightMm: 850 });
    const itemId = await savePieceAsItem(db, piece, room);
    expect((await getItem(db, itemId))?.heightMm).toBe(850);
    await expect(addPiece(db, layout, { ...sofa, heightMm: 0 })).rejects.toThrow(/size/);
    db.close();
  });

  it('sets only the overlap setting and shape, on the item and all its pieces', async () => {
    const { db, room } = await setup();
    const item = await createItem(db, desk);
    const layout = await createLayout(db, room, 'Plan');
    await addPiece(db, layout, { ...sofa, itemId: item });
    await addPiece(db, layout, { ...sofa, itemId: item });
    await addPiece(db, layout, sofa);

    await setItemPlanOptions(db, item, {
      canOverlap: true,
      floorCovering: false,
      onTop: true,
      pieceType: 'table',
      shape: 'round',
      extraWidthMm: null,
      extraDepthMm: null,
    });
    expect(await getItem(db, item)).toMatchObject({
      name: 'Desk',
      canOverlap: true,
      onTop: true,
      pieceType: 'table',
      shape: 'round',
    });
    expect(
      (await listPieces(db, layout)).map((p) => [p.canOverlap, p.onTop, p.pieceType, p.shape]),
    ).toEqual([
      [true, true, 'table', 'round'],
      [true, true, 'table', 'round'],
      [false, false, null, 'rect'],
    ]);
    db.close();
  });

  it('lists where an item is placed, once per layout', async () => {
    const { db, room } = await setup();
    const office = await createRoom(db, 'Office');
    const item = await createItem(db, desk);
    const a = await createLayout(db, office, 'Work');
    const b = await createLayout(db, room, 'Reading corner');
    await addPiece(db, a, { ...sofa, itemId: item });
    await addPiece(db, a, { ...sofa, itemId: item });
    await addPiece(db, b, { ...sofa, itemId: item });

    expect(await listItemPlacements(db, item)).toEqual([
      { layoutId: b, layoutName: 'Reading corner', roomId: room, roomName: 'Living room' },
      { layoutId: a, layoutName: 'Work', roomId: office, roomName: 'Office' },
    ]);

    await deleteItem(db, item);
    expect(await listItemPlacements(db, item)).toEqual([]);
    expect((await listPieces(db, a)).map((piece) => piece.itemId)).toEqual([null, null]);
    db.close();
  });

  it('saves a one-off piece as furniture and links it', async () => {
    const { db, room } = await setup();
    const layout = await createLayout(db, room, 'Plan');
    await addPiece(db, layout, {
      ...sofa,
      canOverlap: true,
      shape: 'l-left',
      extraWidthMm: 900,
      extraDepthMm: 600,
    });
    const [piece] = await listPieces(db, layout);

    const item = await savePieceAsItem(db, piece, room);
    expect(await getItem(db, item)).toMatchObject({
      name: 'Sofa',
      roomId: room,
      widthMm: 2000,
      depthMm: 900,
      heightMm: null,
      canOverlap: true,
      shape: 'l-left',
      extraWidthMm: 900,
      extraDepthMm: 600,
    });
    expect((await listPieces(db, layout))[0].itemId).toBe(item);
    db.close();
  });
});
