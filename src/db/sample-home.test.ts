/**
 * @jest-environment node
 */
import { layoutWarnings } from '@/domain/geometry';

import { listFixtures } from './fixtures-repository';
import { listItems } from './items-repository';
import { listLayouts, listPieces } from './layouts-repository';
import { listEntries, listLists } from './lists-repository';
import { migrate } from './migrations';
import { listOpenings } from './openings-repository';
import { getRoom, listRooms } from './rooms-repository';
import { isHomeEmpty, loadSampleHome } from './sample-home';
import { createTestDb } from './testing/test-db';

async function setup() {
  const db = createTestDb();
  await migrate(db);
  return db;
}

/** Every layout's warnings, as "Layout: kind piece names". */
async function describeWarnings(db: Awaited<ReturnType<typeof setup>>) {
  const result: Record<string, string[]> = {};
  for (const summary of await listRooms(db)) {
    const room = (await getRoom(db, summary.id))!;
    const size = { widthMm: room.widthMm!, lengthMm: room.lengthMm! };
    const openings = await listOpenings(db, room.id);
    const fixtures = await listFixtures(db, room.id);
    for (const layout of await listLayouts(db, room.id)) {
      const pieces = await listPieces(db, layout.id);
      const names = (ids: readonly number[]) =>
        ids.map((id) => pieces.find((p) => p.id === id)!.label).join(' + ');
      result[`${room.name}: ${layout.name}`] = layoutWarnings(pieces, size, openings, fixtures).map(
        (warning) => `${warning.kind} ${names(warning.pieceIds)}`.trim(),
      );
    }
  }
  return result;
}

describe('sample home', () => {
  it('fills an empty home with rooms, layouts, furniture and lists', async () => {
    const db = await setup();
    expect(await isHomeEmpty(db)).toBe(true);
    await loadSampleHome(db);
    expect(await isHomeEmpty(db)).toBe(false);

    const furniturePerRoom = [];
    for (const room of await listRooms(db)) {
      furniturePerRoom.push([room.name, (await listItems(db, { roomId: room.id })).length]);
    }
    expect(furniturePerRoom).toEqual([
      ['Bedroom', 5],
      ['Kitchen', 3],
      ['Living room', 8],
    ]);
    expect((await listLists(db)).map((list) => [list.name, list.entryCount])).toEqual([
      ['Lightbulbs', 3],
      ['Shoes', 2],
      ['Tech', 2],
    ]);
    // Placed pieces are linked to their furniture, so editing one updates the plan.
    for (const room of await listRooms(db)) {
      for (const layout of await listLayouts(db, room.id)) {
        for (const piece of await listPieces(db, layout.id)) expect(piece.itemId).not.toBeNull();
      }
    }
    const [bulb] = await listEntries(db, { listId: (await listLists(db))[0].id });
    expect(bulb.fields.length).toBeGreaterThan(0);
    db.close();
  });

  it('lays rooms out cleanly, apart from one deliberate warning', async () => {
    const db = await setup();
    await loadSampleHome(db);
    expect(await describeWarnings(db)).toEqual({
      'Living room: Sofa facing the TV': [],
      'Living room: Sofa under the window': ['blocks-opening Sofa'],
      'Kitchen: Everyday': [],
      'Bedroom: Bed against the wall': [],
    });
    db.close();
  });

  it('is not empty once anything exists', async () => {
    const db = await setup();
    await db.execAsync(`INSERT INTO lists (name) VALUES ('Tools')`);
    expect(await isHomeEmpty(db)).toBe(false);
    expect((await listItems(db)).length).toBe(0);
    db.close();
  });
});
