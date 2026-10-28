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
