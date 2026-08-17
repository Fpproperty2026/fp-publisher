const fetch = require("node-fetch");

function isConfigured() {
  return !!(process.env.TIKTOK_ACCESS_TOKEN && process.env.TIKTOK_CLIENT_KEY);
}

// Uses TikTok Content Posting API (requires audited "Direct Post" scope approval).
// Docs: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
async function publish({ description, videoUrl }) {
  if (!isConfigured()) {
    return { ok: false, error: "TikTok not connected - requires TikTok Content Posting API approval + TIKTOK_ACCESS_TOKEN in .env" };
  }
  try {
    const initRes = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.TIKTOK_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        post_info: { title: description, privacy_level: "PUBLIC_TO_EVERYONE" },
        source_info: { source: "PULL_FROM_URL", video_url: videoUrl },
      }),
    });
    const json = await initRes.json();
    if (!initRes.ok || json.error?.code !== "ok") {
      return { ok: false, error: json.error?.message || "TikTok init failed" };
    }
    return { ok: true, id: json.data?.publish_id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { isConfigured, publish };
