// Snapchat does not offer a public API for organic/business Story posting.
// Its only public APIs (Marketing API, Conversions API) are for paid ad
// campaigns and event tracking - not for posting to a Story or Spotlight as
// a regular business account. There is no supported "auto-publish" path.
//
// What this connector does instead: it always returns a manual-action result
// so the dashboard can show Snapchat's generated copy + asset in an
// "Export for manual posting" state rather than silently failing.

function isConfigured() {
  return false;
}

async function publish() {
  return {
    ok: false,
    manualOnly: true,
    error:
      "Snapchat has no public API for organic posting. Copy + asset are ready below - post manually via the Snapchat app or Snapchat Ads Manager (for boosted content).",
  };
}

module.exports = { isConfigured, publish };
