# Deployment

## The one rule that matters

**Pushing to `main` deploys the live website.**

Railway watches this repo's `main` branch. Any `git push origin main` triggers an
automatic rebuild and redeploy of the production site. There is no staging step
and no manual approval on Railway's side — the push *is* the deploy.

So: commit freely, push deliberately.

## Repo

| | |
|---|---|
| Remote | `https://github.com/Fpproperty2026/fp-publisher.git` |
| Branch | `main` (this is the deploy branch) |
| Host | Railway (auto-deploys on push to `main`) |

## Workflow

```bash
git add .
git commit -m "describe the change"
# STOP. Do not push until the change has been reviewed and approved.
git push origin main      # <- this deploys to production
```

Commits are cheap and safe — they only touch the local repo. Accumulate as many
as needed. Push only when you actually want the live site updated.

## Railway configuration (already set up)

These are configured on the Railway service and do not need to be repeated:

- **Volume** mounted at `/app/data` — this is what keeps the SQLite database and
  uploaded media alive across deploys. Without it, every deploy wipes post history.
- **Environment variables** — set in Railway's Settings → Variables, never in the repo:
  ```
  PORT=4000
  DATA_DIR=/app/data
  UPLOADS_DIR=/app/data/uploads
  COMPANY_PERMIT_NO=Permit no. 0482387023
  ```
  Plus the platform API credentials (see `API_SETUP.md`). Editing a variable
  restarts the service on its own — no redeploy or push needed.

The `Dockerfile` installs Node 20 plus Python 3 and the news aggregator's
dependencies, so the Dubai News Digest cron and "Run digest now" button work in
production with no extra setup.

## Secrets

`.env` is gitignored and must never be committed. Real credentials live only in
Railway's Variables panel and in your local untracked `.env`. `.env.example` is
the blank template that *is* tracked.

## Known gap

The dashboard has no login — anyone with the Railway URL can generate and publish
posts. Keep the URL private, or add basic auth before wider distribution.
