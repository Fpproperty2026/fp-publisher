require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const multer = require("multer");

const db = require("./src/db");
const { generateAll } = require("./src/engine/generateCopy");

const meta = require("./src/connectors/meta");
const twitter = require("./src/connectors/twitter");
const linkedin = require("./src/connectors/linkedin");
const tiktok = require("./src/connectors/tiktok");
const youtube = require("./src/connectors/youtube");
const snapchat = require("./src/connectors/snapchat");

const news = require("./src/news");
const cron = require("node-cron");

const app = express();
const PORT = process.env.PORT || 4000;

app.set("trust proxy", 1); // so req.protocol is correct (https) behind Railway/Fly/Render's proxy
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// UPLOADS_DIR lets you point media storage at the same mounted persistent
// volume as the DB in production (e.g. /app/data/uploads) so uploaded media
// survives redeploys instead of living in the container's throwaway disk.
const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

app.use("/uploads", express.static(uploadsDir));
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({ dest: uploadsDir });

const CONNECTOR_STATUS = () => ({
  facebook: meta.isConfigured(),
  instagram: meta.isConfigured(),
  x: twitter.isConfigured(),
  linkedin: linkedin.isConfigured(),
  tiktok: tiktok.isConfigured(),
  youtubeShorts: youtube.isConfigured(),
  snapchat: false,
});

// ---- Generate tailored copy for a new piece of content ----
app.post("/api/generate", upload.single("media"), (req, res) => {
  try {
    const { baseCaption, mediaType, propertyTag, community, scheduledFor, platforms } = req.body;
    if (!baseCaption) return res.status(400).json({ error: "baseCaption is required" });

    const requestedPlatforms = platforms ? JSON.parse(platforms) : Object.keys(CONNECTOR_STATUS());
    const generated = generateAll({ baseCaption, mediaType, propertyTag, community });

    const mediaPath = req.file ? `/uploads/${req.file.filename}` : null;

    const stmt = db.prepare(`
      INSERT INTO posts (base_caption, media_path, media_type, scheduled_for, platforms_requested, generated_copy, approvals, publish_status)
      VALUES (@base_caption, @media_path, @media_type, @scheduled_for, @platforms_requested, @generated_copy, '{}', '{}')
    `);
    const info = stmt.run({
      base_caption: baseCaption,
      media_path: mediaPath,
      media_type: mediaType || "image",
      scheduled_for: scheduledFor || null,
      platforms_requested: JSON.stringify(requestedPlatforms),
      generated_copy: JSON.stringify(generated),
    });

    res.json({ id: info.lastInsertRowid, generated, mediaPath, connectorStatus: CONNECTOR_STATUS() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// ---- List all posts (dashboard feed) ----
app.get("/api/posts", (req, res) => {
  const rows = db.prepare("SELECT * FROM posts ORDER BY id DESC").all();
  const posts = rows.map((r) => ({
    ...r,
    platforms_requested: JSON.parse(r.platforms_requested),
    generated_copy: JSON.parse(r.generated_copy),
    approvals: JSON.parse(r.approvals),
    publish_status: JSON.parse(r.publish_status),
  }));
  res.json({ posts, connectorStatus: CONNECTOR_STATUS() });
});

// ---- Edit generated copy for a platform, or toggle approval ----
app.patch("/api/posts/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Post not found" });

  const generated = JSON.parse(row.generated_copy);
  const approvals = JSON.parse(row.approvals);

  if (req.body.copyEdits) {
    for (const [platform, edits] of Object.entries(req.body.copyEdits)) {
      generated[platform] = { ...generated[platform], ...edits };
    }
  }
  if (req.body.approvals) {
    Object.assign(approvals, req.body.approvals);
  }

  db.prepare("UPDATE posts SET generated_copy = ?, approvals = ? WHERE id = ?").run(
    JSON.stringify(generated),
    JSON.stringify(approvals),
    req.params.id
  );
  res.json({ ok: true });
});

// ---- Publish: only platforms marked approved get pushed live ----
app.post("/api/posts/:id/publish", async (req, res) => {
  const row = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Post not found" });

  const generated = JSON.parse(row.generated_copy);
  const approvals = JSON.parse(row.approvals);
  const publishStatus = JSON.parse(row.publish_status);
  const mediaUrl = row.media_path ? `${req.protocol}://${req.get("host")}${row.media_path}` : null;
  const localMediaPath = row.media_path ? path.join(uploadsDir, path.basename(row.media_path)) : null;

  const jobs = {
    facebook: () => meta.publishFacebook({ caption: generated.facebook?.caption, mediaUrl, mediaType: row.media_type }),
    instagram: () => meta.publishInstagram({ caption: generated.instagram?.caption, mediaUrl, mediaType: row.media_type }),
    x: () => twitter.publish({ caption: generated.x?.caption }),
    linkedin: () => linkedin.publish({ caption: generated.linkedin?.caption }),
    tiktok: () => tiktok.publish({ description: generated.tiktok?.description, videoUrl: mediaUrl }),
    youtubeShorts: () => youtube.publish({ title: generated.youtubeShorts?.title, description: generated.youtubeShorts?.description, videoFilePath: localMediaPath }),
    snapchat: () => snapchat.publish(),
  };

  const results = {};
  for (const [platform, approved] of Object.entries(approvals)) {
    if (!approved || !jobs[platform]) continue;
    try {
      results[platform] = await jobs[platform]();
    } catch (e) {
      results[platform] = { ok: false, error: e.message };
    }
  }

  Object.assign(publishStatus, results);
  db.prepare("UPDATE posts SET publish_status = ? WHERE id = ?").run(JSON.stringify(publishStatus), req.params.id);

  res.json({ results });
});

// ---- News digest (Pillar 2), lives in the same app ----

// List available digest dates + the latest one's full content.
app.get("/api/news", (req, res) => {
  const dates = news.listDigests();
  const latest = news.getLatest();
  res.json({ dates, latest });
});

// A specific past digest.
app.get("/api/news/:date", (req, res) => {
  const results = news.getDigest(req.params.date);
  if (!results) return res.status(404).json({ error: "No digest for that date" });
  res.json({ date: req.params.date, results });
});

// Manually trigger a run right now (e.g. "Run digest now" button in the dashboard).
app.post("/api/news/run", async (req, res) => {
  try {
    const { days, top } = req.body || {};
    await news.run({ days, top });
    res.json({ ok: true, latest: news.getLatest() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Automatic daily run at 07:00 Asia/Dubai (03:00 UTC) - one section of the
// same app, no separate scheduler/service needed. Runs only while this
// process stays up, i.e. once deployed live (see DEPLOYMENT.md).
cron.schedule(
  "0 7 * * *",
  () => {
    console.log("[news] running scheduled daily digest...");
    news.run({ days: 1, top: 5 }).then(
      () => console.log("[news] daily digest complete"),
      (e) => console.error("[news] daily digest failed:", e.message)
    );
  },
  { timezone: "Asia/Dubai" }
);

app.listen(PORT, () => {
  console.log(`FP Publisher running at http://localhost:${PORT}`);
});
