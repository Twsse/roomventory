# Roomventory

A local-first home inventory and 2D room planner for iOS, Android and web, built with React Native, Expo and TypeScript.

- **Inventory** — store household items with measurements, shoe sizes, lightbulb types, photos, notes and room locations, and search them.
- **Room planner** — draw a room to scale, place furniture with real dimensions, try alternative layouts and get warnings when things overlap or don't fit.

Everything is stored on the device in SQLite. No account, backend or internet connection needed.

## Getting started

Requires Node.js 22.13 or newer.

```bash
npm install
npm start        # then press i, a or w
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

See [MILESTONES.md](MILESTONES.md) for progress.
