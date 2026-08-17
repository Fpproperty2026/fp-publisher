# FP Publisher — working agreement

Read this before making any change to this repo.

## Git rules (important)

1. **Commit every change.** After completing a piece of work, stage it and commit
   it with a clear message. Do not leave work uncommitted.

2. **NEVER push without explicitly asking the user first, and receiving a yes.**
   This is not a style preference — `git push origin main` triggers an automatic
   Railway deploy of the **live production website**. A push is a deploy.

   Correct behaviour:
   ```
   ... make change ...
   git add -A && git commit -m "..."
   -> then ASK: "Committed. Want me to push? This will deploy to production."
   -> wait for the user's answer. Only push if they say yes.
   ```

3. **Keep the remote in sync — don't let commits pile up.** The user works on the
   live website, so local and `origin/main` should not drift far apart. At each
   natural stopping point, if there are unpushed commits, ask whether to push.
   Don't silently sit on a stack of commits, and don't push to clear them either
   — ask, then act on the answer.

4. Branch is `main`. Remote is `https://github.com/Fpproperty2026/fp-publisher.git`.

5. **Never commit `.env`** or any real API credentials. `.gitignore` blocks it;
   don't override that. `.env.example` is the tracked blank template.

## Project structure

```
server.js                  Express server — generate, list, edit, publish, news endpoints
src/engine/                Content transformation (base caption -> per-platform copy)
  generateCopy.js            The transformation logic
  platformSpecs.js           Char limits, dimensions, posting-time windows
  hashtagPools.js            Hashtag pools mixed in per platform
src/connectors/            One file per platform's real publish API call
  meta.js, twitter.js, linkedin.js, tiktok.js, youtube.js, snapchat.js
src/db.js                  SQLite storage (posts, copy, approvals, publish results)
src/news.js                Spawns the Python aggregator, reads back its JSON
news/
  news_aggregator.py         Pillar 2 — RSS pull, filter, dedupe, summarize
  feeds.json                 RSS sources + keyword filters per category
public/                    Dashboard — plain HTML/CSS/vanilla JS, no build step
                           Two tabs: Content Publisher, Dubai News Digest
```

## Stack

Node.js + Express, better-sqlite3, multer (uploads), node-cron (daily 07:00 Dubai
news digest), oauth-1.0a (X), googleapis (YouTube). News aggregator is Python
(feedparser), called from Node via subprocess. Frontend is deliberately
framework-free.

## Deploy

See `DEPLOYMENT.md`. Short version: Railway auto-deploys on push to `main`;
persistent volume at `/app/data`; all secrets live in Railway Variables.

## Platform reality check

Snapchat has **no public API for organic posting** — that copy is generated for
manual posting and this is not a bug to be fixed. Every other connector requires
its own developer-app approval before it publishes for real; see `API_SETUP.md`.
Until credentials exist for a platform, it reports "Not connected" and publishing
returns a clear error rather than faking success. Keep that behaviour.
