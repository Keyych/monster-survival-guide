-- Wrong-password counts for the moderation login at /admin/comments.
--
-- One row per address per fifteen-minute window. `k` is a keyed hash of the
-- address plus the window number, never the raw IP; `n` is how many wrong
-- passwords it has sent; `exp` is when the window ends, after which the row is
-- swept on the next failed attempt.
--
-- The function creates this table itself the first time someone signs in
-- (functions/admin/comments.ts), so applying this file is optional. It is here
-- so the schema is written down in the same place as the comments table.
CREATE TABLE IF NOT EXISTS admin_logins (
  k   TEXT PRIMARY KEY,
  n   INTEGER NOT NULL,
  exp INTEGER NOT NULL
);
