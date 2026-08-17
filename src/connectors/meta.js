const fetch = require("node-fetch");

const GRAPH = "https://graph.facebook.com/v20.0";

function isConfigured() {
  return !!(process.env.META_PAGE_ACCESS_TOKEN && (process.env.META_PAGE_ID || process.env.META_IG_BUSINESS_ID));
}

async function publishFacebook({ caption, mediaUrl, mediaType }) {
  if (!process.env.META_PAGE_ACCESS_TOKEN || !process.env.META_PAGE_ID) {
    return { ok: false, error: "Facebook not connected - set META_PAGE_ID and META_PAGE_ACCESS_TOKEN in .env" };
  }
  const endpoint = mediaType === "video"
    ? `${GRAPH}/${process.env.META_PAGE_ID}/videos`
    : `${GRAPH}/${process.env.META_PAGE_ID}/photos`;
  const body = new URLSearchParams({
    caption,
    [mediaType === "video" ? "file_url" : "url"]: mediaUrl,
    access_token: process.env.META_PAGE_ACCESS_TOKEN,
  });
  try {
    const res = await fetch(endpoint, { method: "POST", body });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json.error?.message || "Facebook API error" };
    return { ok: true, id: json.id || json.post_id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

async function publishInstagram({ caption, mediaUrl, mediaType }) {
  if (!process.env.META_PAGE_ACCESS_TOKEN || !process.env.META_IG_BUSINESS_ID) {
    return { ok: false, error: "Instagram not connected - set META_IG_BUSINESS_ID and META_PAGE_ACCESS_TOKEN in .env" };
  }
  try {
    // Step 1: create media container
    const containerParams = new URLSearchParams({
      caption,
      access_token: process.env.META_PAGE_ACCESS_TOKEN,
      [mediaType === "video" ? "video_url" : "image_url"]: mediaUrl,
    });
    if (mediaType === "video") containerParams.set("media_type", "REELS");

    const containerRes = await fetch(`${GRAPH}/${process.env.META_IG_BUSINESS_ID}/media`, {
      method: "POST",
      body: containerParams,
    });
    const container = await containerRes.json();
    if (!containerRes.ok) return { ok: false, error: container.error?.message || "IG container creation failed" };

    // Step 2: publish container
    const publishRes = await fetch(`${GRAPH}/${process.env.META_IG_BUSINESS_ID}/media_publish`, {
      method: "POST",
      body: new URLSearchParams({
        creation_id: container.id,
        access_token: process.env.META_PAGE_ACCESS_TOKEN,
      }),
    });
    const published = await publishRes.json();
    if (!publishRes.ok) return { ok: false, error: published.error?.message || "IG publish failed" };
    return { ok: true, id: published.id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { isConfigured, publishFacebook, publishInstagram };
