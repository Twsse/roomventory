# Milestones

`[ ]` todo · `[~]` implemented, awaiting test · `[x]` tested, committed and pushed

## 1. Project foundation and architecture

- [~] Expo + TypeScript scaffold (expo-router, iOS/Android/web)
- [~] Tooling: ESLint, Prettier, `tsc`, Jest (jest-expo)
- [~] Theme tokens (colours, spacing, typography, breakpoints) and base UI components
- [~] Tab navigation: Inventory, Rooms, Settings
- [~] SQLite setup (web WASM config included), migration runner and initial schema
- [~] Units module (mm storage, metric/imperial format + parse) with tests
- [~] Settings: unit system persisted in SQLite
- [~] `MILESTONES.md`

## 2. Furniture, lists and search

- [x] Rooms: create, rename, delete
- [x] Furniture: create, edit, delete with name, room, location detail, notes, tags
- [x] Measurements (width/depth/height) using the unit setting
- [x] Lists tab: your own lists (e.g. Tech, Lightbulbs, Shoes) whose entries hold free-form label/value fields; new entries start with the labels already used in that list
- [x] Room page shows both its furniture and its list entries
- [~] Photos for furniture and list entries: take or pick, view, delete (native files; web stored in DB)
- [~] Search tab across furniture and list entries (name, notes, tags, location, field values); filter by room and list
- [~] Responsive list/detail on tablet and desktop (Furniture tab and list pages)

## 3. Basic 2D room editor

- [ ] Room dimensions (length × width)
- [ ] Layouts per room: create, rename, duplicate, delete
- [ ] Scaled top-down canvas with grid (react-native-svg)
- [ ] Add ad-hoc furniture with real dimensions
- [ ] Drag to move, rotate (±90° / ±15°), exact numeric position/rotation
- [ ] Grid snapping and auto-save
- [ ] Editor layout: bottom panel on phone, side panel on tablet/desktop

## 4. Inventory ↔ planner

- [ ] Add furniture from the Furniture tab into a layout
- [ ] Item dimension changes update placed pieces
- [ ] Item detail shows where it is placed (room / layout)
- [ ] Save an ad-hoc piece to Furniture

## 5. Collision checks, clearance warnings and styling

- [ ] Geometry module (rotated rectangles, SAT overlap, in-bounds, clearance) with tests
- [ ] Overlap and out-of-room warnings (red), clearance warnings (amber)
- [ ] "Doesn't fit in this room" check when adding furniture
- [ ] Warnings panel and configurable clearance distance
- [ ] Visual polish and dark mode review

## 6. Reliability, backup/export and tests

- [ ] JSON export/import of furniture, lists and photos, validated with zod
- [ ] Schema-version check on import
- [ ] Error boundary and friendly error states
- [ ] Repository tests for rooms, furniture, lists, layouts
- [ ] Component tests for key forms
- [ ] Optional: Maestro smoke flow

## 7. Portfolio polish and documentation

- [ ] README: features, screenshots/GIF, architecture, run instructions
- [ ] `docs/ARCHITECTURE.md`
- [ ] App icon and splash screen
- [ ] Empty states and accessibility pass
