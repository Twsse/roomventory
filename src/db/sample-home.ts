import type { AccentName } from '@/domain/colors';
import { FIXTURE_DEFAULTS, type FixtureKind } from '@/domain/fixtures';
import type { FloorKind } from '@/domain/floors';
import type { Opening } from '@/domain/openings';
import type { PieceType } from '@/domain/piece-types';
import { overlapFlags, type FootprintShape, type Overlap } from '@/domain/planner';

import { addFixture } from './fixtures-repository';
import { createItem } from './items-repository';
import { addPiece, createLayout } from './layouts-repository';
import { createEntry, createList, setListColor } from './lists-repository';
import type { Db } from './migrations';
import { addOpening } from './openings-repository';
import { createRoom, setRoomColor, setRoomFloor, setRoomSize } from './rooms-repository';

/**
 * A small furnished example home, so a first visit (e.g. the hosted web demo) shows what the
 * app does instead of empty screens. Everything is in millimetres, positioned as described
 * in `src/domain/planner.ts`: a piece's centre, rotated clockwise, front facing down at 0°.
 * Against a wall, that is 0° for the top wall, 90° right, 180° bottom and 270° left.
 */

type SampleFurniture = {
  name: string;
  widthMm: number;
  depthMm: number;
  heightMm: number;
  pieceType: PieceType;
  overlap?: Overlap;
  shape?: FootprintShape;
  extraWidthMm?: number;
  extraDepthMm?: number;
  locationDetail?: string;
  notes?: string;
  tags?: string[];
};

type SamplePiece = { furniture: string; xMm: number; yMm: number; rotationDeg?: number };

type SampleRoom = {
  name: string;
  color: AccentName;
  floor: FloorKind;
  widthMm: number;
  lengthMm: number;
  openings: Omit<Opening, 'id'>[];
  fixtures: { kind: FixtureKind; xMm: number; yMm: number; rotationDeg?: number }[];
  /** Keyed by a short id that layouts refer to. */
  furniture: Record<string, SampleFurniture>;
  layouts: { name: string; pieces: SamplePiece[] }[];
};

type SampleList = {
  name: string;
  color: AccentName;
  entries: { name: string; room?: string; notes?: string; fields: [string, string][] }[];
};

const doorAt = (
  wall: Opening['wall'],
  offsetMm: number,
  widthMm: number,
  hinge: Opening['hinge'],
) => ({ kind: 'door', wall, offsetMm, widthMm, hinge, swing: 'in' }) as const;
const windowAt = (wall: Opening['wall'], offsetMm: number, widthMm: number) =>
  ({ kind: 'window', wall, offsetMm, widthMm, hinge: 'start', swing: 'in' }) as const;

export const sampleRooms: SampleRoom[] = [
  {
    name: 'Living room',
    color: 'terracotta',
    floor: 'wood',
    widthMm: 4200,
    lengthMm: 5000,
    openings: [doorAt('bottom', 300, 900, 'start'), windowAt('top', 1000, 2000)],
    fixtures: [],
    furniture: {
      sofa: {
        name: 'Sofa',
        widthMm: 2200,
        depthMm: 950,
        heightMm: 850,
        pieceType: 'seating',
        notes: 'Three-seater. The covers can be washed at 40 °C.',
        tags: ['grey', 'fabric'],
      },
      table: {
        name: 'Coffee table',
        widthMm: 1100,
        depthMm: 600,
        heightMm: 450,
        pieceType: 'table',
        tags: ['oak'],
      },
      rug: {
        name: 'Rug',
        widthMm: 2400,
        depthMm: 1700,
        heightMm: 10,
        pieceType: 'decor',
        overlap: 'floor',
      },
      tv: {
        name: 'TV bench',
        widthMm: 1600,
        depthMm: 400,
        heightMm: 500,
        pieceType: 'storage',
        locationDetail: 'Under the TV',
      },
      armchair: {
        name: 'Armchair',
        widthMm: 800,
        depthMm: 800,
        heightMm: 900,
        pieceType: 'seating',
      },
      shelf: {
        name: 'Bookshelf',
        widthMm: 800,
        depthMm: 300,
        heightMm: 1800,
        pieceType: 'storage',
        tags: ['books'],
      },
      lamp: {
        name: 'Floor lamp',
        widthMm: 400,
        depthMm: 400,
        heightMm: 1600,
        pieceType: 'decor',
        shape: 'round',
      },
      plant: {
        name: 'Fiddle-leaf fig',
        widthMm: 500,
        depthMm: 500,
        heightMm: 1300,
        pieceType: 'decor',
        shape: 'round',
        notes: 'Water once a week; likes bright light.',
        tags: ['plant'],
      },
    },
    layouts: [
      {
        name: 'Sofa facing the TV',
        pieces: [
          { furniture: 'rug', xMm: 2650, yMm: 2500, rotationDeg: 90 },
          { furniture: 'sofa', xMm: 3725, yMm: 2500, rotationDeg: 90 },
          { furniture: 'table', xMm: 2600, yMm: 2500, rotationDeg: 90 },
          { furniture: 'tv', xMm: 200, yMm: 2500, rotationDeg: 270 },
          { furniture: 'armchair', xMm: 1300, yMm: 1000 },
          { furniture: 'shelf', xMm: 2600, yMm: 4850, rotationDeg: 180 },
          { furniture: 'lamp', xMm: 3700, yMm: 900 },
          { furniture: 'plant', xMm: 3800, yMm: 4600 },
        ],
      },
      {
        // The sofa stands right under the window, so this layout shows an amber warning.
        name: 'Sofa under the window',
        pieces: [
          { furniture: 'rug', xMm: 2100, yMm: 1500 },
          { furniture: 'sofa', xMm: 2100, yMm: 475 },
          { furniture: 'table', xMm: 2100, yMm: 1600 },
          { furniture: 'tv', xMm: 2600, yMm: 4800, rotationDeg: 180 },
          { furniture: 'armchair', xMm: 3600, yMm: 2600, rotationDeg: 90 },
          { furniture: 'shelf', xMm: 150, yMm: 2600, rotationDeg: 270 },
          { furniture: 'lamp', xMm: 500, yMm: 500 },
          { furniture: 'plant', xMm: 3900, yMm: 4600 },
        ],
      },
    ],
  },
  {
    name: 'Kitchen',
    color: 'ochre',
    floor: 'tiles',
    widthMm: 3400,
    lengthMm: 3600,
    openings: [doorAt('bottom', 2300, 800, 'end'), windowAt('left', 1300, 1200)],
    fixtures: [
      { kind: 'fridge', xMm: 300, yMm: 325 },
      { kind: 'counter', xMm: 1200, yMm: 300 },
      { kind: 'sink', xMm: 2200, yMm: 300 },
      { kind: 'stove', xMm: 2900, yMm: 300 },
    ],
    furniture: {
      table: {
        name: 'Dining table',
        widthMm: 1000,
        depthMm: 1000,
        heightMm: 750,
        pieceType: 'table',
        shape: 'round',
        tags: ['oak'],
      },
      chair: {
        name: 'Dining chair',
        widthMm: 450,
        depthMm: 450,
        heightMm: 850,
        pieceType: 'seating',
        overlap: 'under',
        notes: 'A set of four.',
      },
      fruit: {
        name: 'Fruit bowl',
        widthMm: 300,
        depthMm: 300,
        heightMm: 120,
        pieceType: 'decor',
        shape: 'round',
        overlap: 'top',
      },
    },
    layouts: [
      {
        name: 'Everyday',
        pieces: [
          { furniture: 'table', xMm: 1500, yMm: 2100 },
          { furniture: 'chair', xMm: 1500, yMm: 1450 },
          { furniture: 'chair', xMm: 1500, yMm: 2750, rotationDeg: 180 },
          { furniture: 'chair', xMm: 850, yMm: 2100, rotationDeg: 270 },
          { furniture: 'chair', xMm: 2150, yMm: 2100, rotationDeg: 90 },
          { furniture: 'fruit', xMm: 1500, yMm: 2100 },
        ],
      },
    ],
  },
  {
    name: 'Bedroom',
    color: 'plum',
    floor: 'carpet',
    widthMm: 3500,
    lengthMm: 4000,
    openings: [doorAt('left', 3000, 800, 'end'), windowAt('top', 1000, 1500)],
    fixtures: [],
    furniture: {
      bed: {
        name: 'Double bed',
        widthMm: 1600,
        depthMm: 2000,
        heightMm: 550,
        pieceType: 'bed',
        notes: 'Mattress turned in March.',
      },
      nightstand: {
        name: 'Nightstand',
        widthMm: 450,
        depthMm: 400,
        heightMm: 550,
        pieceType: 'storage',
      },
      wardrobe: {
        name: 'Wardrobe',
        widthMm: 1500,
        depthMm: 600,
        heightMm: 2000,
        pieceType: 'storage',
        notes: 'Winter clothes on the top shelf.',
        tags: ['clothes'],
      },
      desk: {
        name: 'Corner desk',
        widthMm: 1200,
        depthMm: 600,
        heightMm: 750,
        pieceType: 'table',
        shape: 'l-right',
        extraWidthMm: 500,
        extraDepthMm: 500,
      },
      chair: {
        name: 'Desk chair',
        widthMm: 550,
        depthMm: 550,
        heightMm: 1000,
        pieceType: 'seating',
        overlap: 'under',
      },
    },
    layouts: [
      {
        name: 'Bed against the wall',
        pieces: [
          { furniture: 'bed', xMm: 2500, yMm: 2000, rotationDeg: 90 },
          { furniture: 'nightstand', xMm: 3300, yMm: 750, rotationDeg: 90 },
          { furniture: 'nightstand', xMm: 3300, yMm: 3250, rotationDeg: 90 },
          { furniture: 'wardrobe', xMm: 2300, yMm: 3700, rotationDeg: 180 },
          // An L shape is positioned by the centre of its whole outline, chaise part included.
          { furniture: 'desk', xMm: 550, yMm: 1500, rotationDeg: 270 },
          { furniture: 'chair', xMm: 900, yMm: 1700, rotationDeg: 270 },
        ],
      },
    ],
  },
];

export const sampleLists: SampleList[] = [
  {
    name: 'Lightbulbs',
    color: 'ochre',
    entries: [
      {
        name: 'Ceiling light',
        room: 'Living room',
        fields: [
          ['Base', 'E27'],
          ['Watts', '8 W'],
          ['Colour', '2700 K'],
        ],
      },
      {
        name: 'Reading lamp',
        room: 'Bedroom',
        fields: [
          ['Base', 'E14'],
          ['Watts', '5 W'],
          ['Colour', '2700 K'],
        ],
      },
      {
        name: 'Cooker hood',
        room: 'Kitchen',
        fields: [
          ['Base', 'GU10'],
          ['Watts', '4 W'],
        ],
      },
    ],
  },
  {
    name: 'Tech',
    color: 'teal',
    entries: [
      {
        name: 'TV',
        room: 'Living room',
        notes: 'Remote batteries: AAA.',
        fields: [
          ['Model', '55" OLED'],
          ['Bought', '2024'],
          ['Warranty', '5 years'],
        ],
      },
      {
        name: 'Router',
        room: 'Living room',
        fields: [
          ['Model', 'Wi-Fi 6 mesh'],
          ['Location', 'TV bench'],
        ],
      },
    ],
  },
  {
    name: 'Shoes',
    color: 'blue',
    entries: [
      {
        name: 'Winter boots',
        fields: [
          ['Size', '42 EU'],
          ['Stored', 'Wardrobe, bottom shelf'],
        ],
      },
      {
        name: 'Running shoes',
        fields: [
          ['Size', '42.5 EU'],
          ['Bought', 'Spring 2026'],
        ],
      },
    ],
  },
];

/** True when there is nothing yet: no rooms, furniture or lists. */
export async function isHomeEmpty(db: Db): Promise<boolean> {
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT (SELECT COUNT(*) FROM rooms) + (SELECT COUNT(*) FROM items)
          + (SELECT COUNT(*) FROM lists) AS count`,
  );
  return (row?.count ?? 0) === 0;
}

/** Adds the sample home in one transaction: either all of it is added, or nothing. */
export async function loadSampleHome(db: Db): Promise<void> {
  await db.withTransactionAsync(async () => {
    const roomIds = new Map<string, number>();
    for (const room of sampleRooms) {
      const roomId = await createRoom(db, room.name);
      roomIds.set(room.name, roomId);
      await setRoomColor(db, roomId, room.color);
      await setRoomFloor(db, roomId, room.floor);
      await setRoomSize(db, roomId, room.widthMm, room.lengthMm);
      for (const opening of room.openings) await addOpening(db, roomId, opening);
      for (const fixture of room.fixtures) await addFixture(db, roomId, fixtureInput(fixture));

      const itemIds = new Map<string, number>();
      for (const [key, furniture] of Object.entries(room.furniture)) {
        itemIds.set(key, await createItem(db, itemInput(furniture, roomId)));
      }
      for (const layout of room.layouts) {
        const layoutId = await createLayout(db, roomId, layout.name);
        for (const piece of layout.pieces) {
          const furniture = room.furniture[piece.furniture];
          await addPiece(db, layoutId, {
            ...pieceShape(furniture),
            itemId: itemIds.get(piece.furniture)!,
            label: furniture.name,
            xMm: piece.xMm,
            yMm: piece.yMm,
            rotationDeg: piece.rotationDeg ?? 0,
          });
        }
      }
    }

    for (const list of sampleLists) {
      const listId = await createList(db, list.name);
      await setListColor(db, listId, list.color);
      for (const entry of list.entries) {
        await createEntry(db, {
          listId,
          roomId: entry.room ? (roomIds.get(entry.room) ?? null) : null,
          name: entry.name,
          notes: entry.notes ?? '',
          fields: entry.fields.map(([label, value]) => ({ label, value })),
        });
      }
    }
  });
}

/** The size, shape and overlap settings a piece copies from its furniture. */
export function pieceShape(furniture: SampleFurniture) {
  return {
    widthMm: furniture.widthMm,
    depthMm: furniture.depthMm,
    heightMm: furniture.heightMm,
    pieceType: furniture.pieceType,
    shape: furniture.shape ?? 'rect',
    extraWidthMm: furniture.extraWidthMm ?? null,
    extraDepthMm: furniture.extraDepthMm ?? null,
    ...overlapFlags(furniture.overlap ?? 'none'),
  };
}

function itemInput(furniture: SampleFurniture, roomId: number) {
  return {
    ...pieceShape(furniture),
    roomId,
    name: furniture.name,
    locationDetail: furniture.locationDetail ?? '',
    notes: furniture.notes ?? '',
    tags: furniture.tags ?? [],
  };
}

function fixtureInput(fixture: SampleRoom['fixtures'][number]) {
  const size = FIXTURE_DEFAULTS[fixture.kind];
  return {
    kind: fixture.kind,
    label: null,
    xMm: fixture.xMm,
    yMm: fixture.yMm,
    widthMm: size.widthMm,
    depthMm: size.depthMm,
    rotationDeg: fixture.rotationDeg ?? 0,
  };
}
