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

## Imports attachments (src/routes/imp.js)
Permission: `imp` module, resource `*`. Add/delete = `create` on own entry or `edit` on anyone's. View = `view`/`report`, or `create` on own entry.
- `POST /api/imp/upload/start` `{imp_id,name,mime,size}` → `{uid,chunk}`. Allow-list: image/jpeg, png, webp; video/mp4, quicktime, webm. Max 25 MB photo, 1.5 GB video (`MEDIA_MAX` in config.js). Refuses if free disk would drop under size + 5 GB.
- `POST /api/imp/upload/part?uid=&off=` raw body, `Content-Type: application/octet-stream`, header `X-DC-Upload: 1` (CSRF guard). Streamed to `media/tmp/<uid>.part`. Max 12 MB per piece. Wrong offset → 409 `{got}`. A failed piece is cut back, so the client re-sends it. → `{got}`
- `GET /api/imp/upload/status?uid=` → `{got,busy}`.
- `POST /api/imp/upload/finish` `{uid,thumb?}` (thumb = JPEG data URL < 200 KB). Checks size and magic bytes, moves the file, inserts `imp_files`, audit, one Management notification per import per hour. → file row.
- `POST /api/imp/upload/cancel` `{uid}`.
- `GET /api/imp/file?id=[&t=1][&dl=1]` streams the file (thumbnail with t=1, download with dl=1). Supports Range (206). Missing on disk → 404 "File missing".
- `POST /api/imp/file/delete` `{id}`.
- `GET /api/imp/list` rows now include `nf` (file count); with `&f=1` also `files` (id, imp_id, kind, name, size, t).
- `POST /api/imp/save` now returns `{ok,id}`. `POST /api/imp/delete` also deletes the entry's files and folder.
- Router: these raw routes (`rawRoute` in src/router.js) skip the JSON-only check and body buffering; they still need a session.
