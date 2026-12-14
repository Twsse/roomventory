/**
 * @jest-environment node
 */
import {
  addFixture,
  deleteFixture,
  listAllFixtures,
  listFixtures,
  updateFixture,
  type FixtureInput,
} from './fixtures-repository';
import { migrate } from './migrations';
import { createRoom, deleteRoom } from './rooms-repository';
import { createTestDb } from './testing/test-db';

const counter: FixtureInput = {
  kind: 'counter',
  label: null,
  xMm: 600,
  yMm: 300,
  widthMm: 1200,
  depthMm: 600,
  rotationDeg: 0,
};

async function setup() {
  const db = createTestDb();
  await migrate(db);
  const room = await createRoom(db, 'Kitchen');
  return { db, room };
}

describe('fixtures repository', () => {
  it('adds, lists, updates and deletes fixtures per room', async () => {
    const { db, room } = await setup();
    const other = await createRoom(db, 'Bathroom');
    const id = await addFixture(db, room, counter);
    await addFixture(db, other, { ...counter, kind: 'toilet' });

    expect(await listFixtures(db, room)).toEqual([{ ...counter, id, roomId: room }]);
    expect(await listAllFixtures(db)).toHaveLength(2);

    await updateFixture(db, {
      ...counter,
      id,
      kind: 'sink',
      label: '  Island sink ',
      xMm: 1000.4,
      rotationDeg: 90,
    });
    expect(await listFixtures(db, room)).toMatchObject([
      { kind: 'sink', label: 'Island sink', xMm: 1000, rotationDeg: 90 },
    ]);

    await updateFixture(db, { ...counter, id, label: ' ' });
    expect((await listFixtures(db, room))[0].label).toBeNull();

    await deleteFixture(db, id);
    expect(await listFixtures(db, room)).toEqual([]);
  });

  it('rejects a zero size', async () => {
    const { db, room } = await setup();
    await expect(addFixture(db, room, { ...counter, depthMm: 0 })).rejects.toThrow();
    db.close();
  });

  it('rejects a rotation that is not a number', async () => {
    const { db, room } = await setup();
    await expect(addFixture(db, room, { ...counter, rotationDeg: NaN })).rejects.toThrow(
      /rotation/,
    );
    expect(await listFixtures(db, room)).toEqual([]);
    db.close();
  });

  it('removes fixtures with their room', async () => {
    const { db, room } = await setup();
    await addFixture(db, room, counter);
    await deleteRoom(db, room);
    expect(await listAllFixtures(db)).toEqual([]);
  });
});
