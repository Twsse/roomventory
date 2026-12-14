/**
 * Schema migrations. Each entry upgrades the database by one version and runs inside a
 * transaction together with the `user_version` bump. Never edit a shipped migration;
 * append a new one instead.
 */

/** The subset of the expo-sqlite database API that migrations and repositories rely on. */
export type Db = {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: SqlParam[]
  ): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(source: string, ...params: SqlParam[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SqlParam[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

export type SqlParam = string | number | null;

export const migrations: readonly string[] = [
  // 1: initial schema
  `
  CREATE TABLE rooms (
    id INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    width_mm INTEGER,
    length_mm INTEGER,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE items (
    id INTEGER PRIMARY KEY NOT NULL,
    room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
    category TEXT NOT NULL DEFAULT 'general',
    name TEXT NOT NULL,
    location_detail TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '',
    width_mm INTEGER,
    depth_mm INTEGER,
    height_mm INTEGER,
    attributes TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX items_room_id ON items(room_id);
  CREATE INDEX items_category ON items(category);

  CREATE TABLE item_photos (
    id INTEGER PRIMARY KEY NOT NULL,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    uri TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX item_photos_item_id ON item_photos(item_id);

  CREATE TABLE layouts (
    id INTEGER PRIMARY KEY NOT NULL,
    room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX layouts_room_id ON layouts(room_id);

  CREATE TABLE layout_items (
    id INTEGER PRIMARY KEY NOT NULL,
    layout_id INTEGER NOT NULL REFERENCES layouts(id) ON DELETE CASCADE,
    item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
    label TEXT NOT NULL,
    width_mm INTEGER NOT NULL,
    depth_mm INTEGER NOT NULL,
    x_mm INTEGER NOT NULL,
    y_mm INTEGER NOT NULL,
    rotation_deg REAL NOT NULL DEFAULT 0,
    color TEXT
  );
  CREATE INDEX layout_items_layout_id ON layout_items(layout_id);
  CREATE INDEX layout_items_item_id ON layout_items(item_id);

  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  // 2: user-made lists (tech, lightbulbs, shoes…) with free-form fields per entry
  `
  CREATE TABLE lists (
    id INTEGER PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );

  CREATE TABLE list_entries (
    id INTEGER PRIMARY KEY NOT NULL,
    list_id INTEGER NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
    room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    fields TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX list_entries_list_id ON list_entries(list_id);
  CREATE INDEX list_entries_room_id ON list_entries(room_id);
  `,
  // 3: photos on list entries (furniture photos use item_photos from v1)
  `
  CREATE TABLE list_entry_photos (
    id INTEGER PRIMARY KEY NOT NULL,
    entry_id INTEGER NOT NULL REFERENCES list_entries(id) ON DELETE CASCADE,
    uri TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX list_entry_photos_entry_id ON list_entry_photos(entry_id);
  `,
  // 4: doors and windows in a room's walls, shared by all its layouts
  `
  CREATE TABLE room_openings (
    id INTEGER PRIMARY KEY NOT NULL,
    room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('door', 'window')),
    wall TEXT NOT NULL CHECK (wall IN ('top', 'right', 'bottom', 'left')),
    offset_mm INTEGER NOT NULL,
    width_mm INTEGER NOT NULL,
    hinge TEXT NOT NULL DEFAULT 'start' CHECK (hinge IN ('start', 'end')),
    swing TEXT NOT NULL DEFAULT 'in' CHECK (swing IN ('in', 'out'))
  );
  CREATE INDEX room_openings_room_id ON room_openings(room_id);
  `,
  // 5: a colour per room (an accent name); existing rooms get one in turn
  `
  ALTER TABLE rooms ADD COLUMN color TEXT NOT NULL DEFAULT 'sage';
  UPDATE rooms SET color = CASE (id - 1) % 8
    WHEN 0 THEN 'terracotta' WHEN 1 THEN 'ochre' WHEN 2 THEN 'sage' WHEN 3 THEN 'teal'
    WHEN 4 THEN 'blue' WHEN 5 THEN 'plum' WHEN 6 THEN 'rose' ELSE 'walnut' END;
  `,
  // 6: a colour per list (an accent name); existing lists get one in turn
  `
  ALTER TABLE lists ADD COLUMN color TEXT NOT NULL DEFAULT 'sage';
  UPDATE lists SET color = CASE (id - 1) % 8
    WHEN 0 THEN 'terracotta' WHEN 1 THEN 'ochre' WHEN 2 THEN 'sage' WHEN 3 THEN 'teal'
    WHEN 4 THEN 'blue' WHEN 5 THEN 'plum' WHEN 6 THEN 'rose' ELSE 'walnut' END;
  `,
  // 7: furniture that may overlap other pieces (rugs, chairs under a table), copied to pieces
  `
  ALTER TABLE items ADD COLUMN can_overlap INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE layout_items ADD COLUMN can_overlap INTEGER NOT NULL DEFAULT 0;
  `,
  // 8: round and L-shaped furniture, with the L's arm thickness (null: half the shorter side)
  `
  ALTER TABLE items ADD COLUMN shape TEXT NOT NULL DEFAULT 'rect'
    CHECK (shape IN ('rect', 'round', 'l-left', 'l-right'));
  ALTER TABLE items ADD COLUMN arm_mm INTEGER;
  ALTER TABLE layout_items ADD COLUMN shape TEXT NOT NULL DEFAULT 'rect'
    CHECK (shape IN ('rect', 'round', 'l-left', 'l-right'));
  ALTER TABLE layout_items ADD COLUMN arm_mm INTEGER;
  `,
  // 9: L shapes became a body plus an extra part (e.g. a chaise); arm_mm is no longer used
  `
  ALTER TABLE items ADD COLUMN extra_width_mm INTEGER;
  ALTER TABLE items ADD COLUMN extra_depth_mm INTEGER;
  ALTER TABLE layout_items ADD COLUMN extra_width_mm INTEGER;
  ALTER TABLE layout_items ADD COLUMN extra_depth_mm INTEGER;
  `,
  // 10: built-in fixtures (counters, sinks, toilets…), stored per room like doors and windows
  `
  CREATE TABLE room_fixtures (
    id INTEGER PRIMARY KEY NOT NULL,
    room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN
      ('counter', 'sink', 'stove', 'fridge', 'toilet', 'washbasin', 'bathtub', 'shower', 'other')),
    label TEXT,
    x_mm INTEGER NOT NULL,
    y_mm INTEGER NOT NULL,
    width_mm INTEGER NOT NULL,
    depth_mm INTEGER NOT NULL,
    rotation_deg REAL NOT NULL DEFAULT 0
  );
  CREATE INDEX room_fixtures_room_id ON room_fixtures(room_id);
  `,
  // 11: a floor finish per room, drawn under its layouts
  `
  ALTER TABLE rooms ADD COLUMN floor TEXT NOT NULL DEFAULT 'plain'
    CHECK (floor IN ('plain', 'wood', 'tiles', 'carpet', 'stone'));
  `,
  // 12: a height per piece (for shading), copied from the furniture for pieces placed from it
  `
  ALTER TABLE layout_items ADD COLUMN height_mm INTEGER;
  UPDATE layout_items
     SET height_mm = (SELECT NULLIF(i.height_mm, 0) FROM items i WHERE i.id = layout_items.item_id)
   WHERE item_id IS NOT NULL;
  `,
  // 13: floor coverings (rugs, mats) that always lie under everything, and a manual stacking
  // order per piece (0 everywhere until the user moves a piece to the front or back)
  `
  ALTER TABLE items ADD COLUMN floor_covering INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE layout_items ADD COLUMN floor_covering INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE layout_items ADD COLUMN stack_order INTEGER NOT NULL DEFAULT 0;
  `,
  // 14: a piece type (seating, table…) that only changes how pieces are drawn; null means
  // guessed from the name
  `
  ALTER TABLE items ADD COLUMN piece_type TEXT
    CHECK (piece_type IS NULL OR piece_type IN ('seating', 'table', 'bed', 'storage', 'decor', 'other'));
  ALTER TABLE layout_items ADD COLUMN piece_type TEXT
    CHECK (piece_type IS NULL OR piece_type IN ('seating', 'table', 'bed', 'storage', 'decor', 'other'));
  `,
  // 15: pieces that sit on top of others (a lamp on a table), the opposite of sliding under
  `
  ALTER TABLE items ADD COLUMN on_top INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE layout_items ADD COLUMN on_top INTEGER NOT NULL DEFAULT 0;
  `,
];

export const SCHEMA_VERSION = migrations.length;

export async function getSchemaVersion(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (row === null) throw new Error('Could not read the database schema version');
  return row.user_version;
}

/** Brings the database up to SCHEMA_VERSION. Safe to call on every app start. */
export async function migrate(db: Db): Promise<void> {
  // Connection settings must be applied outside the migration transaction.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const current = await getSchemaVersion(db);
  if (current > SCHEMA_VERSION) {
    throw new Error(
      `Database schema v${current} is newer than this app supports (v${SCHEMA_VERSION}).`,
    );
  }

  for (let version = current; version < SCHEMA_VERSION; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[version]);
      // PRAGMA values cannot be bound; `version` is a trusted integer.
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
