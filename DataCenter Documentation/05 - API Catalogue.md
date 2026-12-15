# API Catalogue

All endpoints below are registered in `src/routes/`. All non-public routes require a valid session. The route-level role is shown first; handlers may add finer checks.

## Authentication
| Method | Endpoint | Route gate | Purpose |
|---|---|---|---|
| POST | `/api/login` | Public | Sign in using ID or initials and password |
| POST | `/api/logout` | Any | Delete sessions for current user and clear cookie |
| GET | `/api/people` | Public | Return active users' initials, role and super flag |
| GET | `/api/me` | Any | Return current public user object |
| POST | `/api/password` | Any | Change own password (minimum five characters) |

## State and press production
| Method | Endpoint | Gate | Purpose |
|---|---|---|---|
| GET | `/api/state` | Any | Return role-shaped app data |
| POST | `/api/entry` | Any + press access | Save both shifts for one press/date and reasons |
| POST | `/api/entry/lock` | Admin | Toggle entry status between submitted and locked |
| POST | `/api/target` | Admin | Upsert date-specific press target |
| POST | `/api/default` | Admin | Change press default target |
| POST | `/api/targets/reset` | Admin | Delete targets matching a month prefix |

## Users and departments
| Method | Endpoint | Gate | Purpose |
|---|---|---|---|
| POST | `/api/users` | Super | Create account and return generated password |
| POST | `/api/users/reset` | Super | Reset account password and delete that user's sessions |
| POST | `/api/users/toggle` | Super | Toggle active state; cannot deactivate self |
| POST | `/api/users/remark` | Any + manager check | Update operator/user remark for a managed department |

## Operator module
| Method | Endpoint | Gate | Purpose |
|---|---|---|---|
| POST | `/api/op/workplace` | Any + manager check | Create workplace in permitted department |
| POST | `/api/op/machine` | Any + manager check | Add machine to a workplace |
| POST | `/api/op/target` | Any + manager check | Set workplace target |
| POST | `/api/op/assign` | Any + manager check | Toggle operator/workplace assignment |
| POST | `/api/op/entry` | Any + operator role + assignment | Create/update operator's shift entry |

## Admin and maintenance
| Method | Endpoint | Gate | Purpose |
|---|---|---|---|
| GET | `/api/db` | Super | Read-only table viewer; up to 300 latest rows/table |
| GET | `/api/backups` | Super | List backups and retention settings |
| POST | `/api/backup` | Super | Create manual snapshot |
| GET | `/api/backup/download` | Super | Download named backup |
| POST | `/api/backup/delete` | Super | Delete named backup |
| POST | `/api/purge/preview` | Super | Count rows in requested purge scope |
| POST | `/api/purge` | Super + confirmation | Purge selected press/operator entries in date range |
| POST | `/api/purge/all` | Super + confirmation | Purge all press and operator entries |

## API integration notes
- Frontend API calls are made through `public/js/core/api.js`.
- The endpoint catalogue is derived from the current ZIP; it does not describe undocumented endpoints that may exist in a running server outside this archive.
- `GET /api/people` is public and exposes active initials, role and super-admin indicator. This is visible in source and should be considered when reviewing the sign-in design.

## Imports (src/routes/imp.js)
One row per container (`imp_cont`). Permission: `imp` module, resource `A` (Part A intimation) or `B` (Part B plant receipt); `*` = both. Any imp permission lets a user see all containers and files.
- `GET /api/imp/list?open=1` containers not yet fully received (plus those received today/yesterday); `?from=&to=` by intimation date (report). Rows carry `st` (Awaiting plant / Pending photos / Received), `fc` (files per slot), `nf`. Also `mine` (my last 5 suppliers), `sup`, `mat`, `pol`.
- `GET /api/imp/one?id=` → `{c,files}`.
- `POST /api/imp/a` Part A save/update (create own, edit anyone's) → `{ok,id}`. `POST /api/imp/b` `{id,wb_gross,wb_tare}` (kg). `POST /api/imp/delete` (Part A rights; after receipt only with A edit) also deletes the files.
- Uploads: `POST /api/imp/upload/start` `{imp_id (container id),slot,name,mime,size}` → `{uid,chunk}`; `POST /api/imp/upload/part?uid=&off=` raw octet-stream with header `X-DC-Upload: 1`, max 12 MB per piece, wrong offset → 409 `{got}`; `GET /api/imp/upload/status?uid=`; `POST /api/imp/upload/finish` `{uid,thumb?}` (size + magic bytes checked); `POST /api/imp/upload/cancel`.
- Slots: `mat` (Part A, photo or PDF), `wb` weighbridge slip, `seal`, `sealc`, `door1`, `door2` (Part B, photos), `full`, `u25`, `u50`, `u75`, `empty` (Part B, photo or video). Received = weighbridge weights + at least one file in every Part B slot.
- `GET /api/imp/file?id=[&t=1][&dl=1]` streams with Range (206); missing on disk → 404. `POST /api/imp/file/delete` (own file, or edit on that part).
- Raw routes (`rawRoute` in src/router.js) skip the JSON-only check and body buffering; they still need a session.
