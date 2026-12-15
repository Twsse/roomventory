# Architecture

Roomventory is a local-first app: one TypeScript codebase for iOS, Android and web, with all
data in an on-device SQLite database. There is no server, account or network dependency, which
shapes most of the decisions below.

## Layers

```
src/
├── app/        Screens and navigation (expo-router: every file is a route)
├── features/   Feature UI and glue: planner canvas, backup, photos, search, errors…
├── ui/         Design system: theme tokens and shared components
├── domain/     Pure logic: units, geometry, planner rules (no React Native imports)
├── db/         SQLite schema, migrations and repositories
└── testing/    Jest set-up and helpers for screen tests
```

Dependencies point one way: `app → features → ui / domain / db`. `domain` depends on nothing,
so the hardest logic (collision checks, unit parsing, zoom maths) is plain functions that are
unit tested without a device or renderer.

## Data

### Storage and migrations

- **expo-sqlite** on every platform. On web it runs SQLite compiled to WebAssembly, which needs
  `SharedArrayBuffer`, so the dev server (`metro.config.js`) and hosting must send the
  cross-origin isolation headers (`Cross-Origin-Opener-Policy` / `-Embedder-Policy`). The hosted
  web version (Vercel, `vercel.json`) uses `require-corp`, which Safari supports too; it works because
  the app loads nothing from other sites.
- The schema version is SQLite's `user_version`. `src/db/migrations.ts` holds an append-only
  list of migrations; on start, `migrate()` runs each missing one in its own transaction
  together with the version bump. Shipped migrations are never edited, and a database newer
  than the app is refused rather than misread.
- **All lengths are integer millimetres.** Conversion to and from centimetres, metres, feet and
  inches happens only at the edges, in `src/domain/units.ts`. Saving a form without touching a
  field keeps its exact stored value, so display rounding never drifts a measurement.

### Repositories

Screens never write SQL. Each table group has a repository (`rooms-repository.ts`,
`items-repository.ts`, `layouts-repository.ts`, …) of plain async functions that take a `Db`:

```ts
export type Db = {
  execAsync;
  runAsync;
  getFirstAsync;
  getAllAsync;
  withTransactionAsync;
};
```

This is the subset of expo-sqlite's API the app uses. Because it is so narrow, tests pass in an
in-memory **better-sqlite3** database (`src/db/testing/test-db.ts`) with the same interface, so
repository tests run real SQL, constraints and cascades in milliseconds.

### Data model

| Table                                        | Holds                                                                   |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| `rooms`                                      | Name, size, colour, floor finish                                        |
| `room_openings`                              | Doors and windows on a wall (offset, width, hinge, swing)               |
| `room_fixtures`                              | Built-ins (counters, sinks, bathtubs) shared by all of a room's layouts |
| `items`                                      | Furniture with measurements, shape, type, overlap settings, tags        |
| `item_photos`                                | Photos per furniture item                                               |
| `layouts`                                    | Alternative arrangements of a room                                      |
| `layout_items`                               | Pieces placed in a layout: position, rotation, stacking, colour         |
| `lists`, `list_entries`, `list_entry_photos` | User-made lists with free-form label/value fields                       |
| `settings`                                   | Key/value preferences (units, furniture view)                           |

A placed piece keeps its own copy of size and shape, linked to its furniture by `item_id`.
Editing the furniture updates its pieces; deleting it leaves them in place as one-off pieces
(`ON DELETE SET NULL`). Deleting a room deletes its layouts but keeps its furniture.

### Photos

Photos are stored differently per platform, behind one module with a `.web.ts` variant:

- **iOS/Android** — copied into the app's document directory; the database stores a path
  relative to it, because iOS can move the app container between launches. Files whose rows were
  deleted are cleaned up on the next start.
- **Web** — browsers have no durable file system, so the image is stored in the database as a
  data URI.

### Backup and restore

`src/db/backup.ts` exports every table to one JSON file, with photos embedded as data URIs so a
backup from a phone restores on web and the other way round. Imports are validated with
**zod**: a file that is not a backup or is damaged is rejected with a readable message; a
backup from a newer app version is refused; one from an older version is filled in with column
defaults. The restore runs in a single transaction, so a failure changes nothing. A test fails
if a future migration adds a column the backup format does not cover.

## Room planner

- **Drawing** — the plan is an SVG (react-native-svg) scaled to fit the canvas. Walls, doors
  with swing arcs, windows, fixtures, floor patterns and pieces are drawn in millimetres and
  mapped to pixels once.
- **Interaction** — react-native-gesture-handler drives drag-to-move, pinch-to-zoom and panning.
  The zoom/pan maths lives in `src/domain/viewport.ts`; snapping, clamping into the room and
  hit-testing live in `src/domain/planner.ts`.
- **Warnings** — `src/domain/geometry.ts` models every piece as one or more convex polygons
  (rectangles, ellipses approximated as polygons, L shapes as two parts) and uses the
  **separating axis theorem** to find overlaps, pieces outside the room and pieces blocking a
  door's swing or the space in front of a window. Each piece has an overlap choice that
  exempts it: a rug lies on the floor under everything, a chair may slide under a table, a lamp
  may sit on top of one.
- **Saving** — changes are written as you go; there is no save button in the editor.

## UI and responsiveness

- **Design tokens** in `src/ui/theme.ts`: colours for light and dark mode, spacing, radii,
  typography and breakpoints. Components never use ad-hoc colours or sizes.
- **Breakpoints** — `useBreakpoint()` returns `phone` (< 700 px), `tablet` or `desktop`
  (≥ 1100 px). The same screens adapt: list/detail side by side on wide screens, the planner's
  editing panel at the bottom on phones and beside the canvas on larger screens.
- **Platform differences** stay at the edges: `.web.ts` files for photos and backup files,
  `window.confirm` instead of native alerts on web. Screens themselves are shared.

## Error handling

- Every route exports an **error boundary** (`src/features/errors`). A crashing or failing
  screen shows a friendly message with _Try again_ and _Go back_, while the header and tabs keep
  working. A root boundary covers start-up failures such as the database failing to open.
- Failed data loads are re-thrown during render (`useAsyncError`) so they reach the boundary
  instead of leaving a blank screen. Failed form saves show an alert and keep what was typed.

## Testing

| Level      | What                                                                                       | Where                  |
| ---------- | ------------------------------------------------------------------------------------------ | ---------------------- |
| Unit       | Units, geometry, viewport, stacking, search, colours…                                      | `src/domain/*.test.ts` |
| Repository | Real SQL against in-memory SQLite: CRUD, cascades, migrations, backup                      | `src/db/*.test.ts`     |
| Screen     | Forms rendered with Testing Library against a real in-memory database, navigation recorded | `src/__tests__/forms`  |

Screen tests live outside `src/app/` because expo-router treats every file there as a route.

GitHub Actions runs typecheck, lint, a Prettier check and all tests on every push
(`.github/workflows/ci.yml`).

## Notable decisions

- **Local-first, no backend** — the data is personal and small; keeping it on the device
  removes accounts, hosting costs and privacy concerns, and the app works offline.
- **SQLite over key-value storage** — relations (rooms → layouts → pieces → furniture), cascades
  and transactions are needed, and the same engine runs on all three platforms.
- **Search in JavaScript** — a home inventory is small, and SQLite's `LIKE` only folds ASCII
  case, so "Ø" would not match "ø".
- **Millimetre integers** — no floating-point drift, and metric/imperial is purely a display
  choice.
