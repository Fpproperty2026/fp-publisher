const path = require("path");
const fs = require("fs");
const { execFile } = require("child_process");

const NEWS_DIR = path.join(__dirname, "..", "news");
const SCRIPT = path.join(NEWS_DIR, "news_aggregator.py");
const FEEDS = path.join(NEWS_DIR, "feeds.json");

// Lives on the same persistent volume as the DB/uploads in production
// (see DEPLOYMENT.md) so past digests survive redeploys. Falls back under
// DATA_DIR if that's set (Railway/Fly), otherwise a local ./data/news folder.
const OUTPUT_DIR =
  process.env.NEWS_OUTPUT_DIR ||
  path.join(process.env.DATA_DIR || path.join(__dirname, "..", "data"), "news");
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const PYTHON_BIN = process.env.PYTHON_BIN || "python3";

function run({ days = 1, top = 5 } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      PYTHON_BIN,
      [SCRIPT, "--days", String(days), "--top", String(top), "--feeds", FEEDS, "--output-dir", OUTPUT_DIR],
      { timeout: 120000 },
      (err, stdout, stderr) => {
        if (err) {
          return reject(new Error(stderr || err.message));
        }
        resolve({ stdout, date: new Date().toISOString().slice(0, 10) });
      }
    );
  });
}

function listDigests() {
  if (!fs.existsSync(OUTPUT_DIR)) return [];
  return fs
    .readdirSync(OUTPUT_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(".json", ""))
    .sort()
    .reverse();
}

function getDigest(date) {
  const file = path.join(OUTPUT_DIR, `${date}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function getLatest() {
  const dates = listDigests();
  if (!dates.length) return null;
  return { date: dates[0], results: getDigest(dates[0]) };
}

module.exports = { run, listDigests, getDigest, getLatest };
