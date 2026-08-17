const fetch = require("node-fetch");
const crypto = require("crypto");
const OAuth = require("oauth-1.0a");

function isConfigured() {
  return !!(process.env.X_API_KEY && process.env.X_API_SECRET && process.env.X_ACCESS_TOKEN && process.env.X_ACCESS_TOKEN_SECRET);
}

function client() {
  return OAuth({
    consumer: { key: process.env.X_API_KEY, secret: process.env.X_API_SECRET },
    signature_method: "HMAC-SHA1",
    hash_function(base, key) {
      return crypto.createHmac("sha1", key).update(base).digest("base64");
    },
  });
}

async function publish({ caption }) {
  if (!isConfigured()) {
    return { ok: false, error: "X not connected - set X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET in .env" };
  }
  const url = "https://api.twitter.com/2/tweets";
  const oauth = client();
  const token = { key: process.env.X_ACCESS_TOKEN, secret: process.env.X_ACCESS_TOKEN_SECRET };
  const authHeader = oauth.toHeader(oauth.authorize({ url, method: "POST" }, token));

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { ...authHeader, "Content-Type": "application/json" },
      body: JSON.stringify({ text: caption }),
    });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: JSON.stringify(json.errors || json.detail || json) };
    return { ok: true, id: json.data?.id };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

module.exports = { isConfigured, publish };
