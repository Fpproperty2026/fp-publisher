# Making FP Publisher live

Straight answer first: I can't make it live from inside this session. This app has to run somewhere with its own persistent storage and its own internet address, and getting it there requires an account (and eventually a small monthly bill) that belongs to you — Footprint, not me. What I *can* do, and have done, is make the app itself deploy-ready: it has a `Dockerfile`, it reads `PORT` from the environment, and it now reads `DATA_DIR`/`UPLOADS_DIR` so its database and media survive restarts on a mounted volume. The steps below are the actual clicks/commands to take it from "runs on my laptop" to "runs 24/7 at a URL."

I recommend **Railway** — the whole thing (account to live URL) takes about 10-15 minutes and costs roughly $5/month once your trial credit runs out, because you need a persistent volume for the database and uploaded media. **Fly.io** is a solid alternative if you'd rather use a CLI than a dashboard; steps for both are below.

The `Dockerfile` now also installs Python 3 and the news aggregator's two dependencies (`feedparser`, `requests`), so the Dubai News Digest tab's daily cron job and "Run digest now" button work out of the box on either host — nothing extra to configure for that.

## Option A: Railway (recommended, dashboard-based)

1. Go to railway.app and sign up (GitHub login is easiest).
2. Push this project to a GitHub repo:
   ```bash
   cd fp-publisher
   git init
   git add .
   git commit -m "FP Publisher"
   ```
   Create an empty repo on GitHub (e.g. `fp-publisher`), then:
   ```bash
   git remote add origin https://github.com/<your-username>/fp-publisher.git
   git push -u origin main
   ```
3. In Railway: **New Project → Deploy from GitHub repo** → pick `fp-publisher`. Railway will detect the `Dockerfile` and build automatically.
4. Add a **Volume**: in the service's Settings → Volumes → "New Volume", mount path `/app/data`. This is what keeps your posts and uploaded media across deploys — skip this and every redeploy wipes your history.
5. Add environment variables (Settings → Variables): at minimum
   ```
   PORT=4000
   DATA_DIR=/app/data
   UPLOADS_DIR=/app/data/uploads
   COMPANY_PERMIT_NO=Permit no. 0482387023
   ```
   Then add whichever platform credentials you've gotten set up so far (see `API_SETUP.md`) — `META_PAGE_ID`, `X_API_KEY`, etc.
6. Settings → Networking → **Generate Domain**. You'll get a `https://fp-publisher-production.up.railway.app`-style URL — that's your live app.
7. Every time you `git push`, Railway redeploys automatically.

To add or rotate a platform's credentials later: Settings → Variables → edit → the service restarts automatically, no redeploy needed.

## Option B: Fly.io (CLI-based, no GitHub needed)

1. Install the CLI: `curl -L https://fly.io/install.sh | sh`, then `fly auth signup` (or `fly auth login`).
2. From the project folder: `fly launch` — it reads the included `Dockerfile` and `fly.toml`, asks for an app name and region (pick `dxb` for Dubai/UAE), and says no to a Postgres database (not needed).
3. Create the persistent volume it already expects: `fly volumes create fp_data --size 1 --region dxb`.
4. Set your secrets (same list as the Railway variables above): `fly secrets set META_PAGE_ID=... META_PAGE_ACCESS_TOKEN=... X_API_KEY=...` (repeat for whichever you have).
5. `fly deploy`. You'll get a `https://fp-publisher.fly.dev` URL.

## Which one should you pick?

Railway if you want a dashboard and don't mind using GitHub. Fly.io if you'd rather stay in the terminal and skip GitHub entirely. Either is genuinely fine for a small internal tool like this — don't overthink it.

## Locking the dashboard down

Right now the app has no login — anyone with the URL can generate and publish posts. Before you put this live, either:
- put it behind Railway's / Fly's built-in basic-auth add-on, or
- add a simple password check yourself (a few lines in `server.js` — ask me and I'll add it), or
- keep the Railway/Fly URL private and only share it with your team.

I'd suggest telling me to add basic auth before you actually go live with real credentials plugged in — it's a 10-minute addition and closes an obvious hole.
