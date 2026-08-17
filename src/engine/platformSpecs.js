// Static platform specs used to tailor generated copy and show dimension/format
// guidance in the dashboard. Posting-time windows are general Dubai-audience
// benchmarks (GST / Asia-Dubai) - tune them once you have your own Insights data.

module.exports = {
  facebook: {
    label: "Facebook",
    charLimit: 63206,
    idealLength: "125-250 characters visible before 'See more'",
    dimensions: { feed: "1080x1080 (1:1) or 1080x1350 (4:5)", video: "1080x1920 (Reels) or 1280x720 (feed video)" },
    postingTimes: ["Tue-Thu 12:00-14:00 GST", "Sat-Sun 19:00-21:00 GST"],
    maxHashtags: 30,
  },
  instagram: {
    label: "Instagram",
    charLimit: 2200,
    idealLength: "138-150 characters before 'more', full caption still indexed for search",
    dimensions: { feed: "1080x1350 (4:5 preferred)", reel: "1080x1920 (9:16)", story: "1080x1920 (9:16)" },
    postingTimes: ["Mon-Fri 11:00-13:00 GST", "Wed & Sun 18:00-20:00 GST"],
    maxHashtags: 30,
  },
  x: {
    label: "X (Twitter)",
    charLimit: 280,
    idealLength: "under 280 characters, thread if more context needed",
    dimensions: { image: "1200x675 (16:9)", video: "1280x720, max 2:20" },
    postingTimes: ["Weekdays 08:00-09:30 GST", "Weekdays 17:00-18:30 GST"],
    maxHashtags: 3,
  },
  linkedin: {
    label: "LinkedIn",
    charLimit: 3000,
    idealLength: "150-300 characters before 'see more', professional/investment tone",
    dimensions: { image: "1200x627 (1.91:1)", video: "1080x1920 or 1280x720, max 10 min" },
    postingTimes: ["Tue-Thu 08:00-10:00 GST", "Tue-Thu 12:00-13:00 GST"],
    maxHashtags: 5,
  },
  tiktok: {
    label: "TikTok",
    charLimit: 2200,
    idealLength: "hook in first 1-2 seconds of video, caption 100-150 characters",
    dimensions: { video: "1080x1920 (9:16), 15-60s ideal for hooks, up to 10 min" },
    postingTimes: ["Daily 07:00-09:00 GST", "Daily 19:00-22:00 GST"],
    maxHashtags: 5,
  },
  youtubeShorts: {
    label: "YouTube Shorts",
    charLimit: 100, // title
    idealLength: "title <= 100 chars (SEO keyword up front), description 2-3 sentences + keywords",
    dimensions: { video: "1080x1920 (9:16), <= 60s" },
    postingTimes: ["Daily 12:00-14:00 GST", "Daily 20:00-22:00 GST"],
    maxHashtags: 5,
  },
  snapchat: {
    label: "Snapchat",
    charLimit: 250,
    idealLength: "1-2 short punchy lines + CTA sticker prompt",
    dimensions: { story: "1080x1920 (9:16), video <= 60s per Snap" },
    postingTimes: ["Daily 18:00-23:00 GST"],
    maxHashtags: 2,
    note: "No public organic-posting API exists - export from dashboard and post manually or via Snapchat app.",
  },
};
