# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working rules (save tokens)
- Make minimal, targeted changes. Change only what the task requires: no unrequested refactors, reformatting, renames or "cleanup" of nearby code.
- Match the existing compact code style (short names, dense one-liners). Don't expand or restyle code you aren't changing.
- Read only the files and line ranges you need. Use Grep to locate code before opening whole files, and don't re-read files you have already read.
- Prefer small Edits over rewriting whole files.
- Keep replies short: say what changed and where, without long explanations or restating the code.
- Don't add new files, dependencies, docs or comments unless asked.
- Ask before large or risky changes, such as schema changes, permission changes or deleting data.

## Overview
Data Center is a factory web app for press production entry, reports, operator data entry, and dispatch. It has **zero npm dependencies**. It runs on Node.js **22.13+** using the built-in `node:sqlite` and `http` modules, with a vanilla JS frontend that has no build step.

## Commands
- `npm run dev`: runs `node --watch server.js` and restarts when you save a backend file.
- `npm start` / `node server.js` / `start.bat`: runs the server normally. `start-all.bat` also starts a tunnel for phone access.
- App URL: http://localhost:3000. Users sign in with their initials. A new database is seeded with the passwords in `src/config.js`; accounts created or reset in the app get a random one.
- Env vars: `PORT` (default 3000), `DATA_DIR` (default `./data`), `BACKUP_KEEP` (default 14).
- `npm test`: main flows and security tests (Node's built-in runner, temporary database). There is **no linter or build**. Also run the server and use the app to verify a change. The manual regression checklist is in `DataCenter Documentation/10 - Developer Change Guide.md`.
- Changes under `public/` need only a browser refresh. Changes under `src/` need a server restart.

## Architecture
A single Node process serves a JSON API and static files from `public/`, backed by `data/datacenter.db` (SQLite in WAL mode). Only one server instance should open a given database file.

**Startup** (`src/server.js`): `migrate()` → `seed()` → `require('./routes')` (route files register themselves) → `backup.schedule()` (daily automatic backup) → listen on `127.0.0.1` (Caddy is in front).

**Backend (`src/`)**
- `router.js` is a custom router, not Express. A route is registered as `route(METHOD, path, role, (user, body, res) => result)`, and matching is on the exact path. `role` can be `null` (public), `'any'` (signed in), `'admin'` (`user.role=='admin'`), or `'super'` (`user.super`, i.e. the GS super admin). Handlers do finer checks themselves, such as department, press access, and management via `src/access.js`. To return an HTTP error, throw `bad('msg', status)`. Sessions use the `dc_session` cookie.
- Each `src/routes/*.js` file is one API area. **A new route file must be added to `src/routes/index.js`** or its routes never register.
- `db.js` provides synchronous helpers: `q` (all rows), `q1` (one row), `ex` (run), and `cols(table)`. Always use parameterized values.
- `migrate.js` is the only place schema changes happen. Append repeat-safe changes at the **end** of `migrate()` with existence checks, for example `if(!cols('t').includes('c'))ex('ALTER TABLE ...')`. Never drop or rebuild tables in a way that loses data, because production data lives in `data/`, which is gitignored and must never be overwritten.
- `state.js` builds the role-filtered payload for `/api/state`, which is the main data load for the frontend.
- Changes that matter administratively are audit-logged through the helpers in `util.js`.
- `config.js` defines `PRESSES` (the press list and default targets) and the entry field lists. The server serves the press list to the browser as a **generated `/config.js`**, so presses are defined only in `src/config.js`. `sections.js` lists the flatness sections.

**Frontend (`public/`)**
- The frontend uses plain globals, not ES modules. **Script order in `public/index.html` matters:** generated `/config.js` → `core/*` → `reports/*` → `views/*` → `app.js` last. A new file needs a `<script>` tag inserted in the correct position.
- Key globals: `S` (session/UI state), `V` (screen registry; each `V.key=()=>htmlString`), `api(url, body)`, `draw()` (re-render), `go(tab)`, `run(async()=>...)` (wraps actions and shows errors).
- `core/nav.js` defines `TABS`/`tabsOf(user)`, which set the tabs each role sees, and `TI`, the home tile metadata. Navigation controls only what users see; the server enforces permissions separately, so every permission change must also be made in the route.
- `core/i18n.js` holds Hindi strings for users with `lang='hi'`. When a string has no `HI` entry it is shown in English.
- `reports/models.js` builds one report model (`pressModel`, `cumModel`). The on-screen table, Excel export, and print all use it. `reports/export.js` builds Excel files with ExcelJS, which is loaded from the cdnjs CDN.

## Roles
Admin/GS (super) > Management > HOD > Operator (supervisors can authorize). See `DataCenter Documentation/06 - Roles and Permissions.md`.

## Reference docs
`DataCenter Documentation/` has detailed notes: architecture, API catalogue, DB schema, workflows, and backup/purge. `DEPLOY.md` covers hosting, backup, restore, and purge. These notes were written before some newer areas were added (bulk, dispatch, requests, flatness, user management `um.js`, health), so confirm anything in them against the source.
