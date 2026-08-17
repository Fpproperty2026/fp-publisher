#!/usr/bin/env python3
"""
news_aggregator.py — Footprint Real Estate's daily/weekly Dubai news curator.

Pulls RSS feeds across three tracks (Dubai real estate market trends, finance &
macroeconomics, social media/PropTech trends), keeps what's relevant and recent,
and writes out three ready-to-use files per run:

  output/<date>.json               structured data (for feeding into other tools/pipelines)
  output/<date>-digest.md           editorial-team digest, grouped by category
  output/<date>-social-hooks.txt    plain list of punchy one-line hooks, ready to paste

Usage:
  python3 news_aggregator.py                     # last 24h, top 5 per category
  python3 news_aggregator.py --days 7            # weekly run
  python3 news_aggregator.py --top 8              # more items per category
  python3 news_aggregator.py --feeds myfeeds.json # use a different feed config

Edit feeds.json to add/remove sources or tweak the keyword filters per category —
no code changes needed for that.
"""

import argparse
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from html import unescape
from pathlib import Path

try:
    import feedparser
except ImportError:
    sys.exit("Missing dependency: run `pip install -r requirements.txt` first.")

import requests

USER_AGENT = "Mozilla/5.0 (compatible; FootprintNewsBot/1.0; +https://footprintrealestate.example)"
HTML_TAG_RE = re.compile(r"<[^>]+>")
WHITESPACE_RE = re.compile(r"\s+")


def strip_html(text):
    if not text:
        return ""
    text = HTML_TAG_RE.sub(" ", text)
    text = unescape(text)
    return WHITESPACE_RE.sub(" ", text).strip()


def fetch_feed(url):
    """Fetch and parse one RSS feed. Returns a feedparser FeedParserDict, or None on failure."""
    try:
        resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=12)
        resp.raise_for_status()
        return feedparser.parse(resp.content)
    except Exception as e:
        print(f"  [warn] could not fetch {url}: {e}", file=sys.stderr)
        return None


def entry_datetime(entry):
    for field in ("published_parsed", "updated_parsed"):
        val = entry.get(field)
        if val:
            return datetime(*val[:6], tzinfo=timezone.utc)
    return None


def normalize_title(title):
    return re.sub(r"[^a-z0-9]+", "", title.lower())


def first_n_sentences(text, n=2):
    parts = re.split(r"(?<=[.!?])\s+", text)
    return " ".join(parts[:n]).strip()


def make_social_hook(title, source, link):
    hook_title = title if title.endswith(("?", "!", ".")) else f"{title}."
    return f"👀 {hook_title} — via {source} {link}"


def collect_category(name, config, since, top_n):
    print(f"Fetching category: {config['label']}")
    keywords = [k.lower() for k in config.get("keywords", [])]
    seen_titles = set()
    items = []

    for feed_cfg in config["feeds"]:
        parsed = fetch_feed(feed_cfg["url"])
        if not parsed or not getattr(parsed, "entries", None):
            continue
        for entry in parsed.entries:
            title = strip_html(entry.get("title", "")).strip()
            if not title:
                continue
            key = normalize_title(title)
            if key in seen_titles:
                continue

            published = entry_datetime(entry)
            if published and published < since:
                continue

            summary = strip_html(entry.get("summary", entry.get("description", "")))
            haystack = f"{title} {summary}".lower()
            if keywords and not any(k in haystack for k in keywords):
                continue

            seen_titles.add(key)
            items.append({
                "title": title,
                "summary": summary,
                "link": entry.get("link", ""),
                "source": feed_cfg["name"],
                "published": published.isoformat() if published else None,
            })

    items.sort(key=lambda it: it["published"] or "", reverse=True)
    items = items[:top_n]

    for it in items:
        it["social_hook"] = make_social_hook(it["title"], it["source"], it["link"])
        it["newsletter_snippet"] = f"{first_n_sentences(it['summary'], 2)} (Source: {it['source']})"

    print(f"  -> kept {len(items)} item(s)")
    return items


def render_digest_markdown(date_label, results):
    lines = [f"# Footprint Daily Dubai Digest — {date_label}", ""]
    for cat_key, cat in results.items():
        lines.append(f"## {cat['label']}")
        lines.append("")
        if not cat["items"]:
            lines.append("_No fresh, on-topic stories in this window._")
            lines.append("")
            continue
        for it in cat["items"]:
            lines.append(f"### {it['title']}")
            lines.append(f"*{it['source']}* — {it['published'] or 'undated'}")
            lines.append("")
            lines.append(it["newsletter_snippet"])
            lines.append("")
            lines.append(f"[Read more]({it['link']})")
            lines.append("")
            lines.append(f"**Suggested social hook:** {it['social_hook']}")
            lines.append("")
        lines.append("---")
        lines.append("")
    return "\n".join(lines)


def render_social_hooks(results):
    lines = []
    for cat in results.values():
        if not cat["items"]:
            continue
        lines.append(f"# {cat['label']}")
        for it in cat["items"]:
            lines.append(it["social_hook"])
        lines.append("")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Aggregate Dubai real estate, finance, and PropTech news.")
    parser.add_argument("--days", type=int, default=1, help="Lookback window in days (default: 1 for a daily run, use 7 for weekly)")
    parser.add_argument("--top", type=int, default=5, help="Max items kept per category (default: 5)")
    parser.add_argument("--feeds", default=str(Path(__file__).parent / "feeds.json"), help="Path to feeds config JSON")
    parser.add_argument("--output-dir", default=str(Path(__file__).parent / "output"), help="Where to write output files")
    args = parser.parse_args()

    with open(args.feeds, "r") as f:
        feed_config = json.load(f)

    since = datetime.now(timezone.utc) - timedelta(days=args.days)
    today = datetime.now(timezone.utc).date().isoformat()

    results = {}
    for cat_key, cfg in feed_config.items():
        items = collect_category(cat_key, cfg, since, args.top)
        results[cat_key] = {"label": cfg["label"], "items": items}

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    json_path = out_dir / f"{today}.json"
    md_path = out_dir / f"{today}-digest.md"
    hooks_path = out_dir / f"{today}-social-hooks.txt"

    json_path.write_text(json.dumps(results, indent=2))
    md_path.write_text(render_digest_markdown(today, results))
    hooks_path.write_text(render_social_hooks(results))

    total = sum(len(c["items"]) for c in results.values())
    print(f"\nDone. {total} item(s) across {len(results)} categories.")
    print(f"  {json_path}")
    print(f"  {md_path}")
    print(f"  {hooks_path}")


if __name__ == "__main__":
    main()
