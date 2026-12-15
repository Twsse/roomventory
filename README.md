# Roomventory

[![CI](https://github.com/Twsse/roomventory/actions/workflows/ci.yml/badge.svg)](https://github.com/Twsse/roomventory/actions/workflows/ci.yml)

A local-first home inventory and 2D room planner for **iOS, Android and web**, built with React
Native, Expo and TypeScript.

Keep track of what you own and where it is, then plan your rooms to scale: try furniture in
different arrangements and see straight away if something overlaps, blocks a door or doesn't
fit. Everything stays on your device. There is no account, no backend and no internet needed.

**[Try the live demo →](https://roomventory.vercel.app)** No sign-up needed: tap _Load sample home_
to explore a furnished example home. Everything you add stays in your own browser.

![Room planner: a living-room layout with a warning that the sofa blocks the window](docs/screenshots/planner-editor.jpg)

<p>
  <img src="docs/screenshots/planner.jpg" width="32%" alt="Planner tab with rooms and layout thumbnails" />
  <img src="docs/screenshots/furniture.jpg" width="32%" alt="Furniture list with a detail panel" />
  <img src="docs/screenshots/lists.jpg" width="32%" alt="Lists tab with Lightbulbs, Shoes and Tech" />
</p>

## Features

### Room planner

- Draw rooms to scale with walls, doors (with swing arcs), windows and built-in fixtures such as
  counters, sinks and bathtubs
- Place furniture with real dimensions: rectangles, round tables and L-shaped sofas or desks
- Drag, rotate, pinch to zoom and pan; pieces snap to a grid, and distances to the nearest walls
  are shown while dragging
- Several layouts per room, so you can compare arrangements side by side
- Live warnings: overlapping pieces, pieces outside the room, and anything blocking a door's
  swing or the space in front of a window
- Overlap and stacking per piece: rugs lie under everything, chairs slide under tables, lamps
  sit on top of them
- Floor finishes (wood, tiles, carpet, stone) and shading by furniture height

### Inventory

- Furniture with measurements, room, location, tags, notes and photos
- Furniture links to the planner: change a sofa's size once and every layout using it follows
- Your own lists (tech, lightbulbs, shoes…) with free-form fields such as _Base: E27_
- Search across everything, filtered by room or list
- Metric or imperial units

### Reliability

- A sample home (three furnished rooms, layouts and lists) to explore the app in one tap, and a
  "Start over" option to empty it again
- Full backup to a JSON file, photos included, that restores on any platform
- Friendly error screens instead of crashes
- Light and dark mode; layouts adapt from phones to tablets and desktop browsers

## Tech stack

| Area         | Choice                                                              |
| ------------ | ------------------------------------------------------------------- |
| App          | React Native, Expo SDK 58, TypeScript, expo-router                  |
| Data         | expo-sqlite (WebAssembly on web), versioned migrations, zod         |
| Planner      | react-native-svg, react-native-gesture-handler, Reanimated          |
| Testing      | Jest, React Native Testing Library, better-sqlite3 for in-memory DB |
| Code quality | ESLint, Prettier, strict TypeScript                                 |

## Architecture

- **Pure domain logic** (units, collision geometry, zoom maths) lives in `src/domain` with no
  React Native imports, and is unit tested.
- **Repositories** in `src/db` are the only code that touches SQL. They are written against a
  narrow database interface, so tests run them on a real in-memory SQLite database.
- **All lengths are stored as integer millimetres**; metric and imperial are only a display
  choice.
- **Platform differences stay at the edges** (`.web.ts` files for photo storage and backup
  files); screens are shared by iOS, Android and web.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model, how the planner's
collision checks work, error handling and the testing approach.

## Getting started

Requires Node.js 22.13 or newer.

```bash
npm install
npm start        # then press i (iOS), a (Android) or w (web)
```

The app runs in Expo Go; no native build is needed.

To build the web version as static files (into `dist/`):

```bash
npx expo export -p web
```

It is hosted on Vercel with the settings in [`vercel.json`](vercel.json). SQLite on the web
needs the page to be cross-origin isolated, so the host must send
`Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`.

## Checks

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # Jest: domain, database and form tests
```

The same checks, plus a Prettier format check, run on GitHub Actions for every push
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Project status

Built milestone by milestone; see [MILESTONES.md](MILESTONES.md) for what is done and what is
planned.

## License

[MIT](LICENSE)
