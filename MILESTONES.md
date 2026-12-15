# Milestones

`[ ]` todo · `[~]` implemented, awaiting test · `[x]` tested, committed and pushed

## 1. Project foundation and architecture

- [x] Expo + TypeScript scaffold (expo-router, iOS/Android/web)
- [x] Tooling: ESLint, Prettier, `tsc`, Jest (jest-expo)
- [x] Theme tokens (colours, spacing, typography, breakpoints) and base UI components
- [x] Tab navigation: Inventory, Rooms, Settings
- [x] SQLite setup (web WASM config included), migration runner and initial schema
- [x] Units module (mm storage, metric/imperial format + parse) with tests
- [x] Settings: unit system persisted in SQLite
- [x] `MILESTONES.md`

## 2. Furniture, lists and search

- [x] Rooms: create, rename, delete
- [x] Furniture: create, edit, delete with name, room, location detail, notes, tags
- [x] Measurements (width/depth/height) using the unit setting
- [x] Lists tab: your own lists (e.g. Tech, Lightbulbs, Shoes) whose entries hold free-form label/value fields; new entries start with the labels already used in that list
- [x] Room page shows both its furniture and its list entries
- [x] Photos for furniture and list entries: take or pick, view, delete (native files; web stored in DB)
- [x] Search tab across furniture and list entries (name, notes, tags, location, field values); filter by room and list
- [x] Responsive list/detail on tablet and desktop (Furniture tab and list pages)

## 3. Basic 2D room editor

- [x] Room dimensions (length × width)
- [x] Layouts per room: create, rename, duplicate, delete
- [x] Scaled top-down canvas with grid (react-native-svg)
- [x] Add ad-hoc furniture with real dimensions
- [x] Drag to move, rotate (±90° / ±15°), exact numeric position/rotation
- [x] Grid snapping and auto-save
- [x] Editor layout: bottom panel on phone, side panel on tablet/desktop
- [x] Navigation: Furniture / Planner / Lists tabs, Search and Settings as header icons; Planner tab shows rooms with layout thumbnails

## 4. Inventory ↔ planner

- [x] Add furniture from the Furniture tab into a layout ("Not placed yet" tray in the editor)
- [x] Item dimension changes update placed pieces
- [x] Item detail shows where it is placed (room / layout)
- [x] Save an ad-hoc piece to Furniture

## 5. Collision checks, clearance warnings and room features

- [x] Geometry module (rotated rectangles, SAT overlap, in-bounds, clearance) with tests
- [x] Walls drawn with thickness; doors (with swing arc) and windows placed on walls; pieces within ~25 cm in front of a door or window (or in a door's swing) shown amber
- [x] Overlap and out-of-room warnings (red)
- [x] "Doesn't fit in this room" check when adding furniture
- [x] Warnings panel

- [x] Duplicate a piece from the piece editor; furniture can be placed more than once in a layout (marked in the tray)

## 6. Visual identity

- [x] Richer palette in `theme.ts`: warm neutrals plus a few interior-style accents (light and dark)
- [x] Room colours, shown on room cards, furniture rows and in the planner
- [x] List colours with initials tiles, so the Lists tab reads as collections; edit screens for lists and rooms
- [x] Photo thumbnails on furniture/entry rows, initials fallback
- [x] Optional photo grid view for furniture
- [x] Display font for titles (expo-font), system font for body text
- [x] Softer depth: card shadows, larger radii, more spacing between sections
- [x] Subtle motion with Reanimated (press feedback, list fade-in, panel transitions)
- [x] Friendlier empty states with icons or simple illustrations
- [x] Dark mode review

## 7. Planner visuals

- [x] Colour per piece (uses `layout_items.color`); one-off pieces styled distinctly
- [x] "Can overlap" setting: such pieces are drawn underneath and left out of overlap warnings (rugs, chairs under tables)
- [x] Piece shapes: rectangle, round (tables, plants, lamps) and L-shaped (corner sofas, corner desks)
- [x] Fixtures: built-in counters, stove, sink, toilet, bathtub along walls, shown in every layout
- [x] Dimension lines to the nearest walls while dragging
- [x] Floor texture per room: flat tint plus at most one faint real-size line pattern (plain, wood, tiles, carpet, stone)
- [x] Height shading: taller pieces get a stronger fill and a soft shadow (from `height_mm`)
- [x] Stacking: "Floor covering" setting keeps rugs and mats under everything; To back / Backward / Forward / To front buttons move a piece over or under the others
- [x] Piece types (seating, table, bed, storage, decor, other), guessed from the name and editable; each type only changes the outline (corners, fill weight, back edge), so every piece is styled
- [x] Pinch to zoom and pan on the canvas
- [x] Overlap choice per piece: No / Under / On top / Floor, so a lamp can sit on a table without changing the table
- [x] Decor pieces: soft lobed edge when round, plus an inner ring and centre (or an inset frame line when square)
- [x] Rotation text field removed; the quick turns and the angle in the header cover it
- [x] Warm palette: sunset light mode (peach-sand ground, seigaiha wave pattern under a rose-to-gold glow, peach header/tab bar and cards, sunset-coral accent); indigo-ink dark mode; crimson errors and mustard warnings
- [x] Stronger piece fills (desks, decor and rugs read solid; rugs no longer see-through)

## 8. Reliability, backup/export and tests

- [x] JSON export/import of furniture, lists and photos, validated with zod (Settings → Backup; full backup, restore replaces everything)
- [x] Schema-version check on import (newer backups refused, older ones filled in with defaults)
- [x] Error boundary and friendly error states (app-wide and per-screen boundaries; failed loads go to the boundary; failed form saves show an alert)
- [x] Repository tests for rooms, furniture, lists, layouts (gaps filled: missing records, rejected input, settings)
- [x] Component tests for key forms (furniture, room, list and entry forms against an in-memory database)

## 9. Portfolio polish and documentation

- [x] README: features, screenshots, architecture, run instructions, live demo link
- [x] `docs/ARCHITECTURE.md`
- [x] CI with GitHub Actions: typecheck, lint, format check and tests on every push; status badge in the README (requiring the check on `main` left for later)
- [x] App icon and splash screen: a floor plan with a sofa, table and door, drawn by `scripts/generate-icons.swift`
- [x] Accessibility pass: titles and headings announced as headings; unlabelled fields read their placeholder, and hints/errors are read on focus; the room plan sums itself up (pieces, selection, issues) and offers "Select <piece>" screen-reader actions; light-mode accent and warning darkened to pass WCAG AA contrast as text
- [x] Web version on Vercel at https://roomventory.vercel.app: `vercel.json` (web export build, cross-origin headers for SQLite, rewrite all paths to the app), checked in Safari/iOS
- [x] Sample home: a "Load sample home" option (rooms, layouts, furniture, lists) so first-time visitors of the hosted site see a filled-in app (offered on the empty Furniture, Planner and Lists tabs)
- [x] Start over: Settings → "Delete everything" empties the app (settings kept), so the sample home can be tried again
- [x] Web: opening the app in a second tab shows "Roomventory is open in another tab" with a Reload button, instead of the generic start-up error

## Later ideas

- Several homes: switch between separate homes (e.g. my flat, a flat we're viewing, the sample home), each with its own rooms, furniture and lists
- Non-rectangular rooms (L-shapes)
- Pieces drawn with the item's photo
- Simple 3D preview of a layout
- List tiles as a small collage of their entries' photos
