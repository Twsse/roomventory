/**
 * @jest-environment node
 */
import { migrate } from './migrations';
import {
  addOpening,
  deleteOpening,
  listAllOpenings,
  listOpenings,
  updateOpening,
  type OpeningInput,
} from './openings-repository';
import { createRoom, deleteRoom } from './rooms-repository';
import { createTestDb } from './testing/test-db';

const door: OpeningInput = {
  kind: 'door',
  wall: 'top',
  offsetMm: 500,
  widthMm: 800,
  hinge: 'start',
  swing: 'in',
};

async function setup() {
  const db = createTestDb();
  await migrate(db);
  const room = await createRoom(db, 'Bedroom');
  return { db, room };
}

describe('openings repository', () => {
  it('adds, lists, updates and deletes openings per room', async () => {
    const { db, room } = await setup();
    const other = await createRoom(db, 'Kitchen');
    const id = await addOpening(db, room, door);
    await addOpening(db, other, { ...door, kind: 'window', wall: 'left' });

    expect(await listOpenings(db, room)).toEqual([{ ...door, id, roomId: room }]);
    expect(await listAllOpenings(db)).toHaveLength(2);

    await updateOpening(db, { ...door, id, wall: 'bottom', offsetMm: 1200.4, hinge: 'end' });
    expect(await listOpenings(db, room)).toMatchObject([
      { wall: 'bottom', offsetMm: 1200, hinge: 'end' },
    ]);

    await deleteOpening(db, id);
    expect(await listOpenings(db, room)).toEqual([]);
  });

  it('rejects a zero width', async () => {
    const { db, room } = await setup();
    await expect(addOpening(db, room, { ...door, widthMm: 0 })).rejects.toThrow();
  });

  it('removes openings with their room', async () => {
    const { db, room } = await setup();
    await addOpening(db, room, door);
    await deleteRoom(db, room);
    expect(await listAllOpenings(db)).toEqual([]);
  });
});
