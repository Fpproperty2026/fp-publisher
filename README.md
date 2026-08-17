# FP Publisher

A working local web app for Footprint Real Estate with two sections (tabs) in one app:

- **Content Publisher** (Pillar 1): give it one piece of content (a base Meta caption + an image or video), it generates tailored copy for Facebook, Instagram, X, LinkedIn, TikTok, YouTube Shorts, and Snapchat, shows you everything in a dashboard for review/editing, and — once you approve each platform — publishes it with one click.
- **Dubai News Digest** (Pillar 2): pulls Dubai real estate, finance/macro, and PropTech/social-media RSS feeds, runs automatically every day at 07:00 Dubai time inside this same app (no separate service needed), and shows the digest with copy-ready social hooks per story. You can also trigger a run on demand from the dashboard.

**Read this whole file before you expect the "one click, publishes everywhere" button to actually go live.** The app itself is done and works today for generation + review, on both tabs. Live publishing only works platform-by-platform once you've done that platform's developer setup, because every platform requires you (the business owner) to register a developer app and grant it permission — that isn't something that can be skipped or done on your behalf.

## What works right now, no setup required

- Paste a caption + upload media → get back ready-to-post copy for all 7 platforms, each correctly tailored (character limits, hashtag counts, tone, hooks, dimension specs, and recommended Dubai posting times).
- Every caption automatically includes `Permit no. 0482387023`.
- A review dashboard where you edit any platform's copy inline, approve/reject per platform, and see a history of every post.
- A News Digest tab that runs on a schedule (daily, 07:00 Dubai time) or on demand, with a history of past digests and one-click copy on every social hook.
- Run it with `npm install && npm start`, then open `http://localhost:4000`. The news digest additionally needs Python 3 + `pip install -r news/requirements.txt` (the Dockerfile already does this for you in production).

## What needs your setup before "Publish" actually posts

The **Publish** button calls each platform's real API. Until you add credentials for a platform in `.env` (copy `.env.example` to `.env`), that platform will show "Not connected" and publishing will return a clear error instead of pretending to succeed — it never fakes a post.

| Platform | What you need to get from the platform | Realistic timeline |
|---|---|---|
| Facebook & Instagram | A Meta Developer App, your Facebook Page + linked Instagram Business account, and App Review approval for `pages_manage_posts` + `instagram_content_publish` (Advanced Access) | Days to ~2 weeks for review |
| X (Twitter) | X API v2 developer access with write permission (may require a paid Basic/Pro tier) | Same day to a few days |
| LinkedIn | LinkedIn Marketing Developer Platform access + "Community Management API" product approval for your Company Page | 1-3 weeks (LinkedIn manually reviews these) |
| TikTok | TikTok for Developers app with the Content Posting API's "Direct Post" scope, which requires an audited app review | 2-4 weeks, TikTok is strict here |
| YouTube Shorts | A Google Cloud project, YouTube Data API v3 enabled, OAuth client + a refresh token for your channel | Same day (self-serve) |
| Snapchat | **There is no public API for organic Story/Spotlight posting.** Snapchat's only public APIs are the Marketing (ads) API and Conversions API — there is no way to auto-publish organic content as a regular business, from any tool, not just this one. | Not available — see below |

### About Snapchat specifically

This isn't a gap in this app — no automation tool (Buffer, Later, Hootsuite, Metricool, none of them) can auto-post organic Snapchat content, because Snapchat doesn't expose that capability publicly. The dashboard still generates Snapchat-ready copy, the CTA sticker prompt, and asset specs — you'll just post that one manually in the Snapchat app, or through Snapchat Ads Manager if you want to boost it as a paid post.

## Setup

```bash
cd fp-publisher
npm install
cp .env.example .env       # fill in whatever credentials you already have; leave the rest blank
npm start
```

Open `http://localhost:4000`. The dashboard's "Connector status" panel always shows you, honestly, which platforms are live vs. not-yet-connected.

To add a platform later: register the developer app per the table above, get the token/credentials, drop them into `.env`, restart the app (`npm start`) — no code changes needed.

## How the pieces fit together

```
fp-publisher/
  server.js                 Express server: generate, list, edit, publish endpoints
  src/engine/
    generateCopy.js          The transformation logic (Meta caption -> all platforms)
    platformSpecs.js          Character limits, dimensions, posting-time windows
    hashtagPools.js            Curated hashtag pools it mixes in per platform
  src/connectors/            One file per platform's real publish API call
    meta.js       (Facebook + Instagram, Graph API)
    twitter.js    (X API v2)
    linkedin.js   (LinkedIn UGC Posts API)
    tiktok.js     (TikTok Content Posting API)
    youtube.js    (YouTube Data API v3)
    snapchat.js   (documents the manual-only reality, see above)
  src/db.js                  SQLite storage (data/fp-publisher.db) — every post + copy + approval + publish result is kept
  src/news.js                Runs news/news_aggregator.py as a subprocess, reads back its output, exposes it to server.js
  news/
    news_aggregator.py        Pillar 2's standalone script (also runnable on its own, see news/README.md)
    feeds.json                 RSS sources + keyword filters per category
  public/                    The dashboard (plain HTML/CSS/JS, no build step) — two tabs: Content Publisher, Dubai News Digest
```

### How the news digest is scheduled

`server.js` uses `node-cron` to run the aggregator automatically at 07:00 Asia/Dubai every day, entirely inside this same process — nothing extra to deploy or configure. This only fires while the app is actually running, so once it's deployed live (see `DEPLOYMENT.md`) it'll run on schedule for real; on your laptop it only fires if your laptop happens to be on and the app running at 7am. You can also just click "Run digest now" in the dashboard any time, with your own lookback window and story count.

## Content transformation logic (Pillar 1 spec, as built)

- **Facebook & Instagram**: your base caption, kept intact, with the permit line and up to 30 mixed brand/location/investment/lifestyle hashtags appended.
- **X**: first sentence extracted as a punchy hook, hard-capped at 280 characters including the permit note and 2 hashtags; auto-builds a 3-part thread if your caption is longer than one tweet can hold.
- **LinkedIn**: your caption plus an investor-framing add-on line (ROI/transparency/local support), permit note, 5 professional hashtags.
- **TikTok / YouTube Shorts**: a 4-beat on-screen script (hook / beat / beat / CTA), an SEO-leaning description or title, a note to check TikTok's trending Sounds tab, and Shorts-appropriate dimension specs.
- **Snapchat**: a 1-2 line FOMO caption + a CTA sticker suggestion, flagged for manual posting.

Everything above is currently rule-based (fast, free, works offline). If you'd rather have an LLM rewrite each version more creatively, the only change needed is inside `src/engine/generateCopy.js` — the function signatures stay the same, so the rest of the app doesn't need to change.

## Known limitations / next steps

- Media must be reachable by URL for Facebook/Instagram/TikTok's "pull from URL" upload flow — fine when you run this on a real server with a public URL; on `localhost` you'll need something like `ngrok` for those two connectors during testing, or switch to their direct-upload endpoints (a small change in `meta.js`/`tiktok.js`).
- X media attachment (images/video on the tweet itself) isn't wired up yet — text-only tweets publish today; attaching media needs the X v1.1 chunked media upload flow, which is a contained addition to `twitter.js`.
- No login/auth on the dashboard itself — it's built to run locally or on your own private server. Add basic auth or put it behind your VPN before exposing it publicly.
- Scheduling is captured (`scheduledFor` field) but posts publish immediately when you click Publish — a background job to auto-publish at the scheduled time is a natural next addition to `server.js`.
