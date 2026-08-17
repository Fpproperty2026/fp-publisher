const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

// DATA_DIR lets you point the DB at a mounted persistent volume in production
// (e.g. Railway/Fly volume mounted at /app/data) so posts survive redeploys.
const dataDir = process.env.DATA_DIR || path.join(__dirname, "..", "data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "fp-publisher.db"));

db.exec(`
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  base_caption TEXT NOT NULL,
  media_path TEXT,
  media_type TEXT,
  scheduled_for TEXT,
  platforms_requested TEXT NOT NULL, -- JSON array
  generated_copy TEXT NOT NULL,       -- JSON object keyed by platform
  approvals TEXT NOT NULL DEFAULT '{}', -- JSON object: platform -> bool
  publish_status TEXT NOT NULL DEFAULT '{}', -- JSON object: platform -> status/result
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

module.exports = db;
