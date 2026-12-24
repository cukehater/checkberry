Checkberry is an offline-only PWA (Vite, React 19, React Router, Tailwind CSS v4) used mostly from the iPhone home screen. Design and test for a phone in portrait first.

## Architecture

Read `ARCHITECTURE.md` before changing anything in `src/`. It defines the FSD layer rules, where new code goes, UI/data conventions, and the `pnpm verify` harness that runs on every commit.

## Rules

- Run `pnpm verify`, `pnpm typecheck` and `pnpm test` before declaring any task done.
- Library versions here are newer than most training data (React Router 8, Motion 15, Vite 8, Vitest 5, Tailwind 4). Check the installed types in `node_modules` or the current docs before using an API you only remember.
- Everything must work offline: no CDN, no remote fonts, no network requests. New assets have to be part of the build so the service worker precaches them.
- Do not add a dependency for a few lines of code or for something the browser already does.
- Never rename the OPFS directory or the database file (`src/shared/db/worker.ts`). They hold the data of people who already use the app.
