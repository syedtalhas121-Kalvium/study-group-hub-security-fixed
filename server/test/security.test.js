const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const projectRoot = path.resolve(__dirname, '..', '..');
const serverRoot = path.join(projectRoot, 'server');
const read = (relativePath) => fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');

test('no hardcoded secrets or debug route remain', () => {
  const source = fs.readdirSync(serverRoot, { recursive: true }).filter((entry) => {
    const absolutePath = path.join(serverRoot, entry);
    return fs.statSync(absolutePath).isFile() && !entry.startsWith('test/') && (entry.endsWith('.js') || entry.endsWith('.ts'));
  }).map((entry) => read(path.relative(projectRoot, path.join(serverRoot, entry)))).join('\n');
  assert.doesNotMatch(source, /my-insecure-jwt-secret|super-secret-admin|postgresql:\/\/postgres:password/);
  assert.doesNotMatch(source, /\/api\/debug/);
});

test('server exits before initialization when required environment is missing', () => {
  const result = spawnSync(process.execPath, ['server.js'], { cwd: serverRoot, env: { ...process.env, JWT_SECRET: '', DATABASE_URL: '', ALLOWED_ORIGIN: '' }, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Missing required environment variables/);
});

test('restricted routes and safe projections are present', () => {
  assert.match(read('server/routes/admin.js'), /auth,requireRole\('admin'\)/);
  assert.match(read('server/routes/notes.js'), /router\.use\(auth\)/);
  assert.match(read('server/controllers/noteController.js'), /group member/);
  assert.match(read('server/controllers/noteController.js'), /only delete your own notes/);
  assert.doesNotMatch(read('server/controllers/groupController.js'), /password_hash/);
});

test('logger does not serialize request bodies', () => assert.doesNotMatch(read('server/middleware/logger.js'), /req\.body/));

test('role schema change has a backward-compatible Prisma migration', () => {
  const schema = read('server/prisma/schema.prisma');
  const migration = read('server/prisma/migrations/20261121000000_add_user_role/migration.sql');
  assert.match(schema, /role\s+String\s+@default\("user"\)/);
  assert.match(migration, /ADD COLUMN "role" TEXT NOT NULL DEFAULT 'user'/);
});
