# Security Audit and Remediation

The starter was audited using the six assignment checkpoints. The sixteen listed vulnerabilities were mapped to these fixes: secrets now come from environment variables; startup validates required configuration; CORS is restricted; the debug endpoint and plaintext admin override were removed; admin export requires a verified admin JWT and safe field projection; registration validates email, name, and password complexity; login returns generic 401 errors and logs only email; all protected routes verify Bearer tokens; notes require group membership and can be deleted only by their author or an admin; and all user-facing projections exclude `password_hash`.

| Checkpoint | Before | After |
|---|---|---|
| CP1 | Hardcoded JWT, database, and admin credentials | Environment-backed secrets and role-based admin access |
| CP2 | Debug and admin routes exposed sensitive data | Debug route removed; admin route requires role |
| CP3 | `/auth/me` and group members returned password hashes | Safe Prisma `select` projections |
| CP4 | Cross-user note deletion and non-member posting | Ownership, admin, and membership checks |
| CP5 | Silent startup and permissive CORS | Fail-fast environment validation and restricted origin |
| CP6 | Passwords logged and failed login treated inconsistently | Email-only logging and generic 401/500 handling |

The backend regression suite verifies secret removal, debug-route removal, startup validation, protected routes, safe projections, and the absence of request-body logging.
