const PLATFORM_LABELS = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X (Twitter)",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  youtubeShorts: "YouTube Shorts",
  snapchat: "Snapchat",
};

const platformChecks = document.getElementById("platform-checks");
Object.entries(PLATFORM_LABELS).forEach(([key, label]) => {
  const wrap = document.createElement("label");
  wrap.innerHTML = `<input type="checkbox" name="platform" value="${key}" checked /> ${label}`;
  platformChecks.appendChild(wrap);
});

async function loadConnectorStatus() {
  const res = await fetch("/api/posts");
  const { connectorStatus } = await res.json();
  const el = document.getElementById("connector-status");
  el.innerHTML = Object.entries(PLATFORM_LABELS)
    .map(([key, label]) => {
      const on = connectorStatus[key];
      return `<span class="badge ${on ? "on" : "off"}">${label}: ${on ? "Connected" : "Not connected"}</span>`;
    })
    .join("");
}

function fieldFor(platform, key, value) {
  return `<textarea data-platform="${platform}" data-field="${key}">${value || ""}</textarea>`;
}

function renderGenerated(postId, platform, data) {
  if (!data) return "";
  const rows = [];
  if (data.caption !== undefined) rows.push(`<div>${fieldFor(platform, "caption", data.caption)}</div>`);
  if (data.title !== undefined) rows.push(`<label style="font-size:0.75rem">Title</label>${fieldFor(platform, "title", data.title)}`);
  if (data.description !== undefined) rows.push(`<label style="font-size:0.75rem">Description</label>${fieldFor(platform, "description", data.description)}`);
  if (data.onScreenScript) rows.push(`<div class="meta-line"><strong>On-screen script:</strong><br>${data.onScreenScript.join("<br>")}</div>`);
  if (data.thread) rows.push(`<div class="meta-line"><strong>Thread:</strong><br>${data.thread.join("<br><br>")}</div>`);
  if (data.trendingSoundSuggestion) rows.push(`<div class="meta-line"><strong>Sound:</strong> ${data.trendingSoundSuggestion}</div>`);
  if (data.ctaSticker) rows.push(`<div class="meta-line"><strong>CTA sticker:</strong> ${data.ctaSticker}</div>`);
  if (data.dimensions) rows.push(`<div class="meta-line"><strong>Dimensions:</strong> ${JSON.stringify(data.dimensions)}</div>`);
  if (data.postingTimes) rows.push(`<div class="meta-line"><strong>Best times (GST):</strong> ${data.postingTimes.join(", ")}</div>`);
  if (data.note) rows.push(`<div class="meta-line"><strong>Note:</strong> ${data.note}</div>`);
  return rows.join("");
}

async function loadPosts() {
  const res = await fetch("/api/posts");
  const { posts } = await res.json();
  const feed = document.getElementById("posts-feed");
  feed.innerHTML = "";

  posts.forEach((post) => {
    const div = document.createElement("div");
    div.className = "post";
    const platforms = post.platforms_requested;

    div.innerHTML = `
      <div class="post-header">
        <h3>Post #${post.id}</h3>
        <time>${new Date(post.created_at).toLocaleString()}</time>
      </div>
      ${post.media_path ? `<div class="meta-line">Media: <a href="${post.media_path}" target="_blank">${post.media_path}</a></div>` : ""}
      <div class="platform-list"></div>
      <div class="publish-bar">
        <button class="secondary" data-action="save" data-id="${post.id}">Save edits</button>
        <button data-action="publish" data-id="${post.id}">Publish approved platforms</button>
      </div>
    `;

    const list = div.querySelector(".platform-list");
    platforms.forEach((platform) => {
      const data = post.generated_copy[platform];
      const approved = !!post.approvals[platform];
      const status = post.publish_status[platform];
      const block = document.createElement("div");
      block.className = "platform-block";
      block.innerHTML = `
        <h4>${PLATFORM_LABELS[platform] || platform}
          <label style="font-weight:400;font-size:0.8rem;display:flex;gap:0.3rem;align-items:center;margin:0;">
            <input type="checkbox" class="approve-box" data-platform="${platform}" ${approved ? "checked" : ""} /> Approve
          </label>
        </h4>
        ${renderGenerated(post.id, platform, data)}
        ${status ? `<div class="status-line ${status.ok ? "ok" : "fail"}">${status.ok ? "Published" : "Failed"}: ${status.id || status.error || JSON.stringify(status)}</div>` : ""}
      `;
      list.appendChild(block);
    });

    feed.appendChild(div);
  });

  feed.querySelectorAll('button[data-action="save"]').forEach((btn) => btn.addEventListener("click", () => saveEdits(btn.dataset.id)));
  feed.querySelectorAll('button[data-action="publish"]').forEach((btn) => btn.addEventListener("click", () => publishPost(btn.dataset.id)));
}

async function saveEdits(postId) {
  const post = document.querySelectorAll(".post")[
    [...document.querySelectorAll(".post h3")].findIndex((h) => h.textContent.includes(`#${postId}`))
  ];
  const copyEdits = {};
  post.querySelectorAll("textarea[data-platform]").forEach((ta) => {
    const platform = ta.dataset.platform;
    const field = ta.dataset.field;
    copyEdits[platform] = copyEdits[platform] || {};
    copyEdits[platform][field] = ta.value;
  });
  const approvals = {};
  post.querySelectorAll(".approve-box").forEach((cb) => {
    approvals[cb.dataset.platform] = cb.checked;
  });

  await fetch(`/api/posts/${postId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ copyEdits, approvals }),
  });
  loadPosts();
}

async function publishPost(postId) {
  await saveEdits(postId);
  const res = await fetch(`/api/posts/${postId}/publish`, { method: "POST" });
  const json = await res.json();
  console.log("Publish results", json.results);
  loadPosts();
}

document.getElementById("new-post-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  const checkedPlatforms = [...form.querySelectorAll('input[name="platform"]:checked')].map((c) => c.value);
  formData.append("platforms", JSON.stringify(checkedPlatforms));
  formData.delete("platform");

  const res = await fetch("/api/generate", { method: "POST", body: formData });
  if (!res.ok) {
    alert("Error generating copy: " + (await res.text()));
    return;
  }
  form.reset();
  loadPosts();
});

// ---- Tabs ----
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-content").style.display = btn.dataset.tab === "content" ? "" : "none";
    document.getElementById("tab-news").style.display = btn.dataset.tab === "news" ? "" : "none";
    if (btn.dataset.tab === "news") loadNews();
  });
});

// ---- News digest ----
function renderDigest(results) {
  const view = document.getElementById("news-digest-view");
  if (!results) {
    view.innerHTML = `<p class="meta-line">No digest yet — click "Run digest now" above.</p>`;
    return;
  }
  view.innerHTML = Object.values(results)
    .map((cat) => {
      if (!cat.items.length) {
        return `<section class="card"><h2>${cat.label}</h2><p class="meta-line">No fresh, on-topic stories in this window.</p></section>`;
      }
      const items = cat.items
        .map(
          (it) => `
        <div class="news-item">
          <h4>${it.title}</h4>
          <div class="meta-line">${it.source} · ${it.published ? new Date(it.published).toLocaleString() : "undated"} · <a href="${it.link}" target="_blank">Read more</a></div>
          <p>${it.newsletter_snippet}</p>
          <div class="hook-box">
            <textarea readonly>${it.social_hook}</textarea>
            <button class="secondary copy-hook-btn" type="button">Copy</button>
          </div>
        </div>`
        )
        .join("");
      return `<section class="card"><h2>${cat.label}</h2>${items}</section>`;
    })
    .join("");

  view.querySelectorAll(".copy-hook-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ta = btn.previousElementSibling;
      ta.select();
      navigator.clipboard.writeText(ta.value).catch(() => document.execCommand("copy"));
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = "Copy"), 1500);
    });
  });
}

async function loadNews() {
  const res = await fetch("/api/news");
  const { dates, latest } = await res.json();

  const historyEl = document.getElementById("news-history");
  if (!dates.length) {
    historyEl.innerHTML = `<p class="meta-line">No past digests yet.</p>`;
  } else {
    historyEl.innerHTML = dates
      .map((d, i) => `<span class="history-pill ${i === 0 ? "active" : ""}" data-date="${d}">${d}</span>`)
      .join("");
    historyEl.querySelectorAll(".history-pill").forEach((pill) => {
      pill.addEventListener("click", async () => {
        historyEl.querySelectorAll(".history-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        const r = await fetch(`/api/news/${pill.dataset.date}`);
        const json = await r.json();
        renderDigest(json.results);
      });
    });
  }

  renderDigest(latest ? latest.results : null);
}

document.getElementById("news-run-btn").addEventListener("click", async () => {
  const btn = document.getElementById("news-run-btn");
  const status = document.getElementById("news-run-status");
  const days = document.getElementById("news-days").value || 1;
  const top = document.getElementById("news-top").value || 5;

  btn.disabled = true;
  status.textContent = "Running… this can take up to a minute while it fetches every feed.";
  try {
    const res = await fetch("/api/news/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days: Number(days), top: Number(top) }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Run failed");
    status.textContent = "Done.";
    loadNews();
  } catch (e) {
    status.textContent = "Error: " + e.message;
  } finally {
    btn.disabled = false;
  }
});

loadConnectorStatus();
loadPosts();
