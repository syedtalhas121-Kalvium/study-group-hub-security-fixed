-- Add the role used by JWT claims and role-based authorization.
-- The default keeps existing users valid when this migration is applied.
ALTER TABLE "User"
  ADD COLUMN "role" TEXT NOT NULL DEFAULT 'user';
