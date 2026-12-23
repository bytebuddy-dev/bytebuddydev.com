-- npx wrangler d1 execute bytebuddy-stats --remote --file src/schema.sql
CREATE TABLE IF NOT EXISTS ev (
  ts INTEGER NOT NULL,      -- ms since 1970 (UTC)
  kind TEXT NOT NULL,       -- view | use | read | chat
  path TEXT NOT NULL,       -- page path
  ref TEXT NOT NULL,        -- site the visitor came from (host only, '' = direct)
  country TEXT NOT NULL,    -- 2-letter code from Cloudflare
  device TEXT NOT NULL,     -- mobile | tablet | desktop
  land INTEGER NOT NULL     -- 1 = first page of a visit
);
CREATE INDEX IF NOT EXISTS ev_ts ON ev (ts);
