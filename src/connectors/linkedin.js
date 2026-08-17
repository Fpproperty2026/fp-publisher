const fetch = require("node-fetch");

function isConfigured() {
  return !!(process.env.LINKEDIN_ORG_URN && process.env.LINKEDIN_ACCESS_TOKEN);
}

async function publish({ caption }) {
  if (!isConfigured()) {
    return { ok: false, error: "LinkedIn not connected - set LINKEDIN_ORG_URN and LINKEDIN_ACCESS_TOKEN in .env" };
  }
  const body = {
    author: process.env.LINKEDIN_ORG_URN, // e.g. "urn:li:organization:12345678"
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text: caption },
        shareMediaCategory: "NONE",
      },
    },
    visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
  };
  try {
    const res = await fetch("https://api.linkedin.com/v2/ugcPosts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.message || `LinkedIn API error (${res.status})` };
    return { ok: true, id: res.headers.get("x-restli-id") || json.id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { isConfigured, publish };
