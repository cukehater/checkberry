# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Checkberry is an offline-only habit and schedule PWA (Vite, React 19, React Router, Tailwind CSS v4, pnpm), used mostly from the iPhone home screen. All data lives in a SQLite file in the browser's storage (OPFS); there is no server, login, or sync.

@AGENTS.md
@ARCHITECTURE.md

## Commands

```bash
pnpm dev                        # dev server (no service worker on localhost)
pnpm verify                     # lint + prettier --check + steiger (FSD) + knip; any error OR warning fails it; runs on every commit via husky
pnpm typecheck                  # tsc --noEmit (not in the commit hook, run it yourself)
pnpm test                       # vitest run
pnpm test src/entities/habit    # tests under one path
pnpm test -t 'streak'           # tests whose name matches
pnpm format                     # prettier --write .
pnpm knip:fix                   # remove unused exports/deps (never deletes files)
pnpm build                      # vite build to dist/ + workbox service worker (dist/sw.js)
pnpm preview --host 127.0.0.1   # serve dist/; use 127.0.0.1, not localhost, to get the service worker
```

Check flows in a browser with `playwright-cli`, then in the iPhone simulator with the app added to the home screen: that is the only place to check safe areas, the status bar, the keyboard, long press and drag. The home screen app has its own storage, separate from Safari, per origin.

Xcode and iOS simulators are installed, but `xcode-select` points to Command Line Tools, so prefix simulator commands with `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` (plain `xcrun simctl` fails with "unable to find utility").

```bash
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
xcrun simctl list devices booted                 # use the UDID when several are booted
xcrun simctl openurl <udid> http://127.0.0.1:4173
xcrun simctl terminate <udid> com.apple.webapp   # quit the home screen app; open it twice to pick up a new build
xcrun simctl io <udid> screenshot <file>.png
xcrun simctl ui <udid> appearance dark|light
```

`simctl` cannot tap or swipe. Send raw HID touches to `idb_companion` (`/opt/homebrew/bin/idb_companion`) from the `fb-idb` Python client in a scratch venv: touch down, move in small steps, touch up (`client.hid(async_generator)`); hold about 0.8s for a long press. A finger placed while a list is still coasting only stops the scroll, so wait about 3s after a flick. HID text goes through the Korean keyboard layout when that is active (`rk` types `가`). To see a sub-second animation, record with `xcrun simctl io <udid> recordVideo --codec h264 <file>.mov` (stop with SIGINT) and pull frames with an `AVAssetImageGenerator` swift script. Haptics and real-device timing still need a phone. Verify with typecheck, tests, `pnpm verify`, a build, and screenshots (light and dark), and say plainly what was not checked by interaction. Impeccable review screenshots go in `.impeccable/review/`.

## Runtime flow

1. `src/app/main.tsx` creates the `SQLiteDatabase` (a web worker opens the file) and the `ready` promise: `migrate`, `normalizeHabitIcons` (moves old habit icon keys to `ph:<Phosphor name>`), `loadTheme`, `loadPhosphorIcons`. The root route loader waits for it, `BrandSplash` covers the app until then and for at least 0.7s, and `ErrorScreen` shows the cause and a retry button if the DB cannot open. It also asks the browser to keep the storage (`navigator.storage.persist()`) and registers the service worker.
2. The loader of the `Shell` route reads the `onboarded` setting and redirects to `/welcome` until it is `'1'`.
3. `src/app/Shell.tsx` keeps all four tabs mounted and draws settings and sheets over them from the URL.
4. Screens read with `useQuery` (`src/shared/db/useQuery.ts`), which re-runs its SQL when a table it reads changes. Writes go through repo functions in `src/entities/*/model/repo.ts`, so saving in a sheet refreshes every mounted tab without manual state passing.
5. Sheets use `FormScreen` and `useSheetGuard` (asks before discarding edits, also on browser back). After adding a task the sheet calls `showHighlight(path, id)` and closes to that tab.

## Before every commit

Update the md docs in the same commit as the code, never later. Check each one against what changed:

- `DESIGN.md`: any visual or interaction change (colors, tokens, sizes, copy patterns, components, motion, screen layout). Remove descriptions of things that no longer exist.
- `ARCHITECTURE.md`: new or removed shared components and exports, layer or folder rules, conventions, verify harness changes.
- `CLAUDE.md`: commands, runtime flow, data notes (schema, stored value formats), simulator or tooling pitfalls learned.
- `PRODUCT.md`: user-facing capabilities or constraints (for example a level count or a dependency named there).
- `assets/lottie/README.md` and other folder READMEs: assets added or removed.

If none needs a change, say so in the commit report. `pnpm verify` runs prettier on the md files too.

## Design docs

- `PRODUCT.md`: users, purpose, capabilities, brand commitments (product truth for design work).
- `DESIGN.md`: the current visual system (tokens, components, motion). Update it whenever UI conventions change.

## Data notes

- Tables: `settings` (key/value), `task_groups`, `events` (dated or undated tasks, `start_date`/`end_date` as `YYYY-MM-DD`), `habits`, `habit_logs` (a row means done; unchecking deletes the row).
- `events.title` may start with an emoji picked in the sheet, stored as `<emoji> <title>` in the same column; the sheet splits it back (`splitEmoji`/`joinEmoji` in `pages/event/model/emoji.ts`).
- Manual order: `events.sort_order` is the order inside a group on the tasks tab; `events.today_order` is the today tab order for '오늘 할 일' (kept separate so reordering on one tab does not change the other). `habits.sort_order` is shared by the today and habits tabs. Reorders renumber the whole list including rows hidden by filters (`reorderIds`) in one `UPDATE … FROM json_each(?)`, so screens never draw a half-applied order. Each arrow tap saves at once; cancelling writes back the order kept in screen state when the mode was turned on (`restoreIds`).
- `habits.frequency_type` is `daily`, `weekdays`, `weekly` or `monthly`; the monthly target (1 to 28) is stored in `weekly_target` too.
- `events.repeat_day` keeps the original day of a monthly repeat (31) while `start_date` falls on a shorter month (28), so the next month returns to 31. NULL means "use the day of `start_date`". Editing the dates in the sheet clears it.
- `events.priority` uses three levels stored as 1 (낮음), 3 (보통), 5 (높음); old 2/4 values are read by range (`priorityOf`). `habits.icon_key` is `ph:<Phosphor name>`; old keys are normalized on startup and after restore.
- Dates are device-local calendar strings; date math in `src/shared/lib/dates.ts` parses them as UTC midnight to avoid DST issues.
- The DB file is `checkberry/justdoit.db` in OPFS, opened with `AccessHandlePoolVFS`. Do not rename either one: people's data is there. On first start `src/shared/db/adopt.ts` moves the data of older versions, which used another folder name, and leaves the marker file `checkberry.ready`.
- Backups are JSON through the share sheet on touch devices, a download elsewhere (`src/features/backup`). There is no automatic snapshot, so restore and wipe tell the user to make a backup first.
- `settings` keys: `onboarded`, `theme`, `last_backup_at`, `recentIcons`, `recentEmojis` (JSON arrays, `useRecent`).
