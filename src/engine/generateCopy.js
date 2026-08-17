const specs = require("./platformSpecs");
const tags = require("./hashtagPools");

const PERMIT = process.env.COMPANY_PERMIT_NO || "Permit no. 0482387023";

function stripHashtags(text) {
  return text.replace(/#\w+/g, "").replace(/\s{2,}/g, " ").trim();
}

function firstSentence(text, maxLen) {
  const clean = stripHashtags(text);
  const sentence = clean.split(/(?<=[.!?])\s/)[0] || clean;
  return sentence.length > maxLen ? sentence.slice(0, maxLen - 1).trim() + "…" : sentence;
}

function truncate(text, maxLen) {
  return text.length > maxLen ? text.slice(0, maxLen - 1).trim() + "…" : text;
}

/**
 * Core transformation. Rule-based (no external API call), so it works offline
 * and instantly. Swap the body of any of these functions for an LLM call later
 * if you want richer rewriting - the interface (baseCaption, media, opts) stays
 * the same.
 */
function generateAll({ baseCaption, mediaType = "image", propertyTag = "location", community = "" }) {
  const clean = stripHashtags(baseCaption).trim();
  const out = {};

  // ---- Facebook / Instagram (Meta): use enhanced base content ----
  const metaHashtags = [
    ...tags.brand,
    ...tags.pick(tags.location, 14),
    ...tags.pick(tags.investment, 8),
    ...tags.pick(tags.lifestyle, 5),
  ].slice(0, specs.facebook.maxHashtags);

  const metaBody = `${clean}\n\n${PERMIT}`;
  out.facebook = {
    caption: `${metaBody}\n\n${metaHashtags.join(" ")}`,
    hashtags: metaHashtags,
    dimensions: specs.facebook.dimensions,
    postingTimes: specs.facebook.postingTimes,
  };
  out.instagram = {
    caption: `${metaBody}\n\n${metaHashtags.join(" ")}`,
    hashtags: metaHashtags,
    dimensions: specs.instagram.dimensions,
    postingTimes: specs.instagram.postingTimes,
  };

  // ---- X: punchy hook, hard 280 cap, 2-3 hashtags ----
  const xHashtags = tags.xCore.slice(0, specs.x.maxHashtags);
  const hook = firstSentence(clean, 180);
  let xBody = `${hook}\n\n${xHashtags.join(" ")}`;
  if (xBody.length > 279 - (PERMIT.length + 1)) {
    xBody = truncate(hook, 279 - (PERMIT.length + xHashtags.join(" ").length + 3)) + `\n${xHashtags.join(" ")}`;
  }
  out.x = {
    caption: truncate(`${hook}\n${xHashtags.join(" ")} · ${PERMIT}`, 280),
    hashtags: xHashtags,
    thread: clean.length > 180
      ? [truncate(hook, 260), truncate(`More: ${clean.slice(180)}`, 260), `${PERMIT} ${xHashtags.join(" ")}`]
      : null,
    dimensions: specs.x.dimensions,
    postingTimes: specs.x.postingTimes,
  };

  // ---- LinkedIn: professional / investment framing ----
  const liHashtags = tags.pick(tags.linkedinCore.concat(tags.investment), specs.linkedin.maxHashtags);
  out.linkedin = {
    caption: `${clean}\n\nWhy it matters for investors: strong ROI fundamentals, transparent transaction support, and boots-on-the-ground guidance from Footprint's team.\n\n${PERMIT}\n\n${liHashtags.join(" ")}`,
    hashtags: liHashtags,
    dimensions: specs.linkedin.dimensions,
    postingTimes: specs.linkedin.postingTimes,
  };

  // ---- TikTok / YouTube Shorts: hook-driven script + SEO description ----
  const shortHashtags = tags.tiktokCore.slice(0, specs.tiktok.maxHashtags);
  const hookLine = firstSentence(clean, 60);
  out.tiktok = {
    onScreenScript: [
      `HOOK (0-2s): "${hookLine}?"`,
      `BEAT 1 (2-6s): Show the space / view - text overlay: key selling point`,
      `BEAT 2 (6-12s): Price/ROI or location callout - text overlay: numbers`,
      `CTA (last 2s): "DM 'INVEST' to see the floor plan" - on-screen CTA`,
    ],
    description: `${truncate(clean, 140)} ${shortHashtags.join(" ")} ${PERMIT}`,
    trendingSoundSuggestion: "Use a trending upbeat/luxury-lifestyle audio from TikTok's Commercial Music Library (check Sounds > Trending daily)",
    dimensions: specs.tiktok.dimensions,
    postingTimes: specs.tiktok.postingTimes,
  };

  out.youtubeShorts = {
    title: truncate(`${hookLine} | Dubai Real Estate`, specs.youtubeShorts.charLimit),
    onScreenScript: out.tiktok.onScreenScript,
    description: `${truncate(clean, 300)}\n\n${PERMIT}\n${shortHashtags.join(" ")}`,
    dimensions: specs.youtubeShorts.dimensions,
    postingTimes: specs.youtubeShorts.postingTimes,
  };

  // ---- Snapchat: casual, FOMO, CTA sticker ----
  const snapHashtags = tags.snapCore.slice(0, specs.snapchat.maxHashtags);
  out.snapchat = {
    caption: truncate(`${hookLine} 👀 Swipe up before it's gone! ${snapHashtags.join(" ")}`, specs.snapchat.charLimit),
    ctaSticker: "Add a 'Swipe Up' or poll sticker: \"Interested? Yes / Tell me more\"",
    dimensions: specs.snapchat.dimensions,
    postingTimes: specs.snapchat.postingTimes,
    note: specs.snapchat.note,
  };

  return out;
}

module.exports = { generateAll, PERMIT };
