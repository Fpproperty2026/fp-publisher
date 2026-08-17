const { google } = require("googleapis");
const fs = require("fs");

function isConfigured() {
  return !!(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_REFRESH_TOKEN);
}

async function publish({ title, description, videoFilePath }) {
  if (!isConfigured()) {
    return { ok: false, error: "YouTube not connected - set YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN in .env" };
  }
  if (!videoFilePath || !fs.existsSync(videoFilePath)) {
    return { ok: false, error: "No local video file available to upload to YouTube" };
  }
  try {
    const oauth2Client = new google.auth.OAuth2(process.env.YOUTUBE_CLIENT_ID, process.env.YOUTUBE_CLIENT_SECRET);
    oauth2Client.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN });
    const youtube = google.youtube({ version: "v3", auth: oauth2Client });

    const res = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: { title, description, tags: ["Dubai Real Estate", "Footprint Real Estate"] },
        status: { privacyStatus: "public", selfDeclaredMadeForKids: false },
      },
      media: { body: fs.createReadStream(videoFilePath) },
    });
    return { ok: true, id: res.data.id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { isConfigured, publish };
