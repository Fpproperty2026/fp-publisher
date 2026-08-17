# Registering each platform's API into FP Publisher

For every platform below: get the credentials from the platform's developer console, paste them into your `.env` file (local) or your host's environment variables (Railway/Fly — see `DEPLOYMENT.md`), then restart the app. No code changes needed. The dashboard's "Connector status" panel will flip from "Not connected" to "Connected" the moment the right variables are present.

Developer consoles change their exact menus fairly often — if a button below has moved, search the platform's official developer docs for the term in **bold**, that's usually still the right feature name.

---

## 1. Meta — Facebook & Instagram

You need: a Facebook Page for Footprint, an Instagram **Business or Creator account** linked to that Page, and a Meta Developer App.

1. Go to developers.facebook.com → **My Apps** → **Create App** → choose type "Business."
2. In the app, add the **Facebook Login for Business** and **Instagram Graph API** products.
3. Under App Settings → Basic, note your App ID and App Secret.
4. Go to **Tools → Graph API Explorer**, select your app, and generate a **User Access Token** with these permissions: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`.
5. Exchange that short-lived token for a **long-lived Page Access Token** (60 days, renewable) — Meta's docs call this "Long-Lived Access Tokens"; the Graph API Explorer can do this exchange for you, or use the `/oauth/access_token?grant_type=fb_exchange_token` endpoint.
6. Find your Page ID (Page → About → Page transparency, or `GET /me/accounts` with your user token) and your linked Instagram Business Account ID (`GET /{page-id}?fields=instagram_business_account`).
7. Submit for **App Review**: request Advanced Access for `pages_manage_posts` and `instagram_content_publish`. Meta will ask for a screen recording showing the actual publish flow — you can record yourself using the FP Publisher dashboard doing this. This step is what takes the 1-2 weeks; everything above is same-day.
8. Put into `.env`:
   ```
   META_PAGE_ID=...
   META_IG_BUSINESS_ID=...
   META_PAGE_ACCESS_TOKEN=...
   ```

Note: Instagram/Facebook publishing via this connector expects your media to be reachable at a public URL (it pulls from `mediaUrl`) — this works automatically once the app is deployed live (Railway/Fly give you a public URL); on localhost you'd need a tunnel.

---

## 2. X (Twitter)

1. Go to developer.x.com → apply for a developer account if you don't have one (instant for most accounts now).
2. Create a **Project** and an **App** inside it.
3. In the app's **Keys and tokens** tab: generate API Key & Secret (consumer keys), and under "Authentication Tokens" generate an **Access Token & Secret** for your own account — make sure the app's permission level is set to **Read and Write** before generating these, otherwise regenerate them after switching permissions.
4. Put into `.env`:
   ```
   X_API_KEY=...
   X_API_SECRET=...
   X_ACCESS_TOKEN=...
   X_ACCESS_TOKEN_SECRET=...
   ```
5. Posting text tweets works on the free tier's write access; if you hit rate/tier errors, check your app's plan under the Developer Portal's **Products** tab — X changes free-tier limits periodically.

---

## 3. LinkedIn (Company Page)

1. Go to developer.linkedin.com → **Create app**, link it to your Footprint Company Page (you must be a page admin).
2. Under **Products**, request **"Share on LinkedIn"** and **"Community Management API"** — the second one is what allows posting as the organization and requires LinkedIn's manual review (this is the 1-3 week step).
3. Once approved, use LinkedIn's OAuth 2.0 3-legged flow to get an access token with `w_organization_social` scope: redirect a page admin through `https://www.linkedin.com/oauth/v2/authorization`, exchange the returned code at `https://www.linkedin.com/oauth/v2/accessToken`.
4. Find your Company Page's URN: `urn:li:organization:<your numeric org id>` — visible in your Page admin URL or via the `GET /organizationAcls` endpoint.
5. Put into `.env`:
   ```
   LINKEDIN_ORG_URN=urn:li:organization:XXXXXXX
   LINKEDIN_ACCESS_TOKEN=...
   ```
   Access tokens expire (typically 60 days) — you'll refresh this periodically unless you set up the refresh-token flow.

---

## 4. TikTok

1. Go to developers.tiktok.com → **Manage apps** → **Create an app**.
2. Add the **Content Posting API** product and apply for the **Direct Post** scope — this is TikTok's audited review and is the strictest/slowest of all six (2-4 weeks, sometimes more). Be specific in the application about Footprint's use case (scheduled real-estate marketing content, single business account, human review before every post).
3. Once approved, connect your creator/business TikTok account through TikTok's OAuth flow to get a user access token.
4. Put into `.env`:
   ```
   TIKTOK_CLIENT_KEY=...
   TIKTOK_CLIENT_SECRET=...
   TIKTOK_ACCESS_TOKEN=...
   ```
5. Because this API pulls video from a URL, your app needs to be deployed (public URL) before this connector can actually post — same as Meta.

---

## 5. YouTube (Shorts)

This is the fastest one — fully self-serve, no manual review for personal/testing use.

1. Go to console.cloud.google.com → create a project (e.g. "FP Publisher").
2. **APIs & Services → Library** → enable **YouTube Data API v3**.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID** → application type "Desktop app."
4. Configure the OAuth consent screen (External, add your Google account as a test user if the app stays in "Testing" mode — fine for a single-channel internal tool, no Google review needed).
5. Get a refresh token once, using Google's OAuth playground (developers.google.com/oauthplayground): set your own Client ID/Secret in the playground's settings gear, authorize scope `https://www.googleapis.com/auth/youtube.upload`, exchange for tokens, copy the **refresh token** it gives you.
6. Put into `.env`:
   ```
   YOUTUBE_CLIENT_ID=...
   YOUTUBE_CLIENT_SECRET=...
   YOUTUBE_REFRESH_TOKEN=...
   ```
Refresh tokens don't expire under normal use, so this is a one-time setup.

---

## 6. Snapchat

There's nothing to register. As covered in `README.md`, Snapchat's only public APIs are the **Marketing API** (paid ads) and **Conversions API** (event tracking) — there is no public endpoint for posting organic content to a Story or Spotlight as a regular business account, from FP Publisher or any other tool. The dashboard still writes you a ready-to-post caption, CTA sticker prompt, and dimension spec for every piece of content; post that one manually in the Snapchat app, or route it through Snapchat Ads Manager if you want to run it as a paid placement (that does have a real, registerable API, and I can wire that connector up separately if you want paid Snap ads automated later — different product, different setup).

---

## Fastest path if you want to test the "Publish" button today

Set up **YouTube** first — it's the only one with zero waiting period. That'll prove the whole publish pipeline (dashboard → API call → live post) end-to-end while Meta, LinkedIn, and TikTok's reviews are in progress.
