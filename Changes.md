# Security Audit and Remediation

This document records the six assignment checkpoints and all sixteen vulnerabilities from the starter repository. The fixes are implemented on the `security-fixes` branch, which is the head branch of the submitted pull request.

## Repository evidence

- Fork/repository: https://github.com/syedtalhas121-Kalvium/study-group-hub-security-fixed
- Fix branch: `security-fixes`
- Pull request: https://github.com/syedtalhas121-Kalvium/study-group-hub-security-fixed/pull/1
- Baseline branch: `main` (`66326b4`); security commit: `70fc15c`
- Backend regression command: `cd server && npm test`
- Migration command for an existing PostgreSQL database: `cd server && npx prisma migrate deploy`

## Six checkpoint results

| Checkpoint | Vulnerability observed in `main` | Remediation and evidence |
|---|---|---|
| CP1 | JWT, database, and admin credentials were hardcoded. | `server/config/auth.js`, `server/lib/prisma.js`, and `server/prisma.config.ts` read environment variables; `config/admin.js` was removed. |
| CP2 | The debug route exposed configuration and the admin route lacked role authorization. | `server/routes/debug.js` and its controller were removed; `server/routes/admin.js:1` requires `auth` and `requireRole('admin')`. |
| CP3 | `/api/auth/me` and group details returned `password_hash`. | `server/controllers/authController.js:5` and `server/controllers/groupController.js:1` use safe Prisma projections. |
| CP4 | Users could delete another user's note or post to an unjoined group. | `server/controllers/noteController.js:1` checks membership, ownership, and admin role. |
| CP5 | Missing environment variables did not stop startup and CORS accepted any origin. | `server/server.js:2` fails fast; `server/server.js:3` uses `ALLOWED_ORIGIN`. |
| CP6 | Request bodies were logged and failed login returned an incorrect status. | `server/middleware/logger.js:1` avoids request bodies; `server/controllers/authController.js:4` returns generic `401` for invalid credentials. |

## All sixteen vulnerabilities: before, after, and code reference

| # | Vulnerability | Before (`main`) | Fix in `security-fixes` |
|---:|---|---|---|
| 1 | Hardcoded JWT secret | `server/config/auth.js` contained a literal secret. | `server/config/auth.js:1` reads `JWT_SECRET` from the environment and startup validates it in `server/server.js:2`. |
| 2 | Hardcoded database URL | Prisma configuration contained a literal PostgreSQL URL. | `server/lib/prisma.js:1` and `server/prisma.config.ts:1` use `DATABASE_URL`. |
| 3 | No startup validation | The server started with undefined security configuration. | `server/server.js:2` checks `JWT_SECRET`, `DATABASE_URL`, and `ALLOWED_ORIGIN` before initialization. |
| 4 | Insecure CORS | The starter allowed every origin. | `server/server.js:3` restricts CORS to `process.env.ALLOWED_ORIGIN` and enables credentials only for that origin. |
| 5 | Debug configuration exposure | `/api/debug/config` returned live secrets without authentication. | `server/routes/debug.js` and `server/controllers/debugController.js` were deleted; no `/api/debug` route is registered. |
| 6 | Password hash leakage from `/auth/me` | The full Prisma user object was returned. | `server/controllers/authController.js:5` selects only `id`, `email`, `name`, `role`, and `createdAt`. |
| 7 | Admin data breach | Any authenticated user could call the admin export. | `server/routes/admin.js:1` requires a verified token and `requireRole('admin')`; `server/controllers/adminController.js:1` returns safe fields only. |
| 8 | Hardcoded admin password | `super-secret-admin` was a source-code credential. | `server/config/admin.js` was removed; authorization uses the verified JWT role. |
| 9 | Weak registration validation | Weak passwords and malformed emails were accepted. | `server/controllers/authController.js:5` enforces trimmed valid email, 2–80 character name, and 8–128 character password with uppercase and number. |
| 10 | Insecure logging | Login/request logging could serialize plaintext passwords. | `server/middleware/logger.js:1` records method and path only; login logs email only at `server/controllers/authController.js:4`. |
| 11 | Poor login error handling | Invalid credentials were treated as a server error. | `server/controllers/authController.js:4` returns `401` with a generic message; unexpected failures return a generic `500`. |
| 12 | Note deletion BOLA | A logged-in user could delete another user's note. | `server/controllers/noteController.js:1` permits the author or a JWT-authenticated admin only. |
| 13 | Shadow poster | A logged-in user could post to a group they had not joined. | `server/controllers/noteController.js:1` checks group membership before creating a note. |
| 14 | Sensitive group member data | Group responses included member password hashes. | `server/controllers/groupController.js:1` selects member `id`, `name`, and `email` only. |
| 15 | Admin override exposure | Note deletion accepted a hardcoded override password. | `server/controllers/noteController.js:1` contains no password override; admin access comes from `req.user.role` after JWT verification. |
| 16 | Missing token validation | Restricted note/group/admin handlers were reachable without verification. | `server/routes/notes.js:1`, `server/routes/groups.js:1`, and `server/routes/admin.js:1` apply the authentication middleware before handlers. |

## Database migration and existing-data verification

The new `User.role` field is represented in `server/prisma/schema.prisma` as `String @default("user")`. The checked-in migration at `server/prisma/migrations/20261121000000_add_user_role/migration.sql` adds the column as `TEXT NOT NULL DEFAULT 'user'`. PostgreSQL therefore backfills existing users with the least-privileged `user` role while allowing newly registered users to receive the same default.

Against an existing database, apply and verify the change with:

```bash
cd server
npx prisma migrate deploy
npx prisma migrate status
npx prisma db pull --print | grep -A5 'model User'
```

Expected verification is a successful migration, no pending migrations, and a `User.role` field with default `user`. Do not promote a user by editing the database directly; use a controlled administrative operation and review the resulting JWT role.

## Reproducible verification

From the repository root:

```bash
cd server
npm ci
npm test
```

The suite checks that hardcoded secrets and the debug route are absent, startup fails when required environment variables are missing, protected routes and safe projections are present, and request bodies are not logged. The test result is captured in `evidence/security-test-output.txt`.
