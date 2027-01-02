/* Archive sidebar + manual read ticks.
   Ticks live in localStorage by default. With an optional fine-grained GitHub
   token entered on the page, they also sync to site/read.json in the repo. */
(function () {
  "use strict";

  const READS_KEY = "must-read:reads";
  const TOKEN_KEY = "must-read:gh-token";
  const body = document.body;
  const root = body.dataset.root || ".";
  const repo = body.dataset.repo || "rohitnookala/must-read";
  const currentDay = body.dataset.day || "";
  const api = "https://api.github.com/repos/" + repo + "/contents/site/read.json";

  const list = document.getElementById("day-list");
  const todayBox = document.getElementById("read-today");
  const tokenInput = document.getElementById("gh-token");
  const connectBtn = document.getElementById("gh-connect");
  const disconnectBtn = document.getElementById("gh-disconnect");
  const statusEl = document.getElementById("sync-status");

  let reads = {};
  try {
    reads = JSON.parse(localStorage.getItem(READS_KEY) || "{}") || {};
  } catch (e) {
    reads = {};
  }
  let token = "";
  try {
    token = localStorage.getItem(TOKEN_KEY) || "";
  } catch (e) {
    token = "";
  }
  let manifest = [];
  let pushTimer = null;
  let pushing = false;
  let pushAgain = false;

  function saveLocal() {
    try { localStorage.setItem(READS_KEY, JSON.stringify(reads)); } catch (e) {}
  }
  function status(msg) {
    if (statusEl) statusEl.textContent = msg;
  }
  function headers() {
    return {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Cache-Control": "no-cache"
    };
  }
  function encode64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function decode64(b64) {
    const bin = atob((b64 || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return new TextDecoder().decode(bytes);
  }
  function validDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ""); }

  function render() {
    if (todayBox && currentDay) todayBox.checked = !!reads[currentDay];
    if (!list) return;
    const todayLink = document.createElement("a");
    todayLink.className = "today-link";
    todayLink.href = root + "/index.html";
    todayLink.textContent = "↑ Today's page";
    list.replaceChildren(todayLink);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    manifest.forEach(function (entry) {
      if (!validDate(entry.date)) return;
      const day = entry.date;
      const isRead = !!reads[day];
      const isCurrent = day === currentDay;
      const row = document.createElement("div");
      row.className = "day-row" + (isCurrent ? " active" : "");

      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = isRead;
      box.setAttribute("aria-label", "Mark " + day + " as read");
      box.addEventListener("change", function () { setRead(day, box.checked); });

      const link = document.createElement("a");
      link.className = "day-link" + (isCurrent ? " active" : "") + (isRead ? " read" : "");
      link.href = root + "/days/" + day + ".html";
      link.title = day + (entry.title ? " — " + entry.title : "");
      if (isRead) {
        const tick = document.createElement("span");
        tick.className = "tick";
        tick.textContent = "✓";
        link.appendChild(tick);
      }
      const dateEl = document.createElement("span");
      dateEl.className = "day-date";
      dateEl.textContent = day.slice(8, 10) + " " + months[parseInt(day.slice(5, 7), 10) - 1];
      link.appendChild(dateEl);
      if (entry.title) {
        const titleEl = document.createElement("span");
        titleEl.className = "day-title";
        titleEl.textContent = entry.title;
        link.appendChild(titleEl);
      }

      row.appendChild(box);
      row.appendChild(link);
      list.appendChild(row);
    });
    if (token) {
      const count = Object.keys(reads).length;
      status("Synced (" + count + " read" + (count === 1 ? "" : "s") + ")");
    }
  }

  function setRead(day, value) {
    if (!validDate(day)) return;
    if (value) reads[day] = true;
    else delete reads[day];
    saveLocal();
    render();
    if (token) schedulePush();
  }

  async function fetchRemote() {
    const res = await fetch(api + "?ref=main", { headers: headers(), cache: "no-store" });
    if (res.status === 404) return { sha: null, data: {} };
    if (!res.ok) throw new Error("GitHub " + res.status);
    const json = await res.json();
    let data = {};
    if (json.content) {
      try { data = JSON.parse(decode64(json.content)) || {}; } catch (e) { data = {}; }
    }
    return { sha: json.sha || null, data: data };
  }

  function mergeReads(remote) {
    let changed = false;
    Object.keys(remote || {}).forEach(function (day) {
      if (validDate(day) && remote[day] && !reads[day]) {
        reads[day] = true;
        changed = true;
      }
    });
    if (changed) { saveLocal(); render(); }
  }

  async function pushReads() {
    if (!token || pushing) return;
    pushing = true;
    pushAgain = false;
    try {
      const remote = await fetchRemote();
      mergeReads(remote.data);
      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetch(api, {
          method: "PUT",
          headers: Object.assign({ "Content-Type": "application/json" }, headers()),
          body: JSON.stringify({
            message: "update read ticks",
            content: encode64(JSON.stringify(reads, null, 1) + "\n"),
            sha: remote.sha,
            branch: "main"
          })
        });
        if (res.ok) {
          const after = await res.json();
          remote.sha = after.content && after.content.sha ? after.content.sha : remote.sha;
          status("Synced (" + Object.keys(reads).length + " read" +
                 (Object.keys(reads).length === 1 ? "" : "s") + ")");
          break;
        }
        if (res.status === 409 && attempt === 0) {
          const fresh = await fetchRemote();
          remote.sha = fresh.sha;
          mergeReads(fresh.data);
          continue;
        }
        throw new Error("GitHub " + res.status);
      }
    } catch (e) {
      status("Sync failed: " + e.message + " (ticks saved in this browser)");
    } finally {
      pushing = false;
      if (pushAgain) schedulePush();
    }
  }

  function schedulePush() {
    if (!token) return;
    if (pushing) { pushAgain = true; return; }
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushReads, 700);
  }

  if (todayBox) {
    todayBox.checked = !!reads[currentDay];
    todayBox.addEventListener("change", function () { setRead(currentDay, todayBox.checked); });
  }

  if (connectBtn) {
    connectBtn.addEventListener("click", async function () {
      token = (tokenInput.value || "").trim();
      try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
      if (!token) { status("Paste a token first"); return; }
      status("Connecting…");
      try {
        const remote = await fetchRemote();
        mergeReads(remote.data);
        await pushReads();
      } catch (e) {
        status("Could not connect: " + e.message);
      }
    });
  }
  if (disconnectBtn) {
    disconnectBtn.addEventListener("click", function () {
      token = "";
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
      if (tokenInput) tokenInput.value = "";
      status("Disconnected — ticks saved in this browser only");
    });
  }
  if (tokenInput && token) tokenInput.value = token;
  if (token) status("Sync enabled");

  (async function init() {
    try {
      const res = await fetch(root + "/days/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error("manifest " + res.status);
      const data = await res.json();
      manifest = Array.isArray(data) ? data : [];
    } catch (e) {
      manifest = [];
    }
    render();
    if (token) {
      try {
        const remote = await fetchRemote();
        mergeReads(remote.data);
        status("Synced (" + Object.keys(reads).length + " read" +
               (Object.keys(reads).length === 1 ? "" : "s") + ")");
      } catch (e) {
        status("Sync unavailable: " + e.message);
      }
    }
  })();
})();
