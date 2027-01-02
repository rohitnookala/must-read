/* Archive navigation: mobile slide-over drawer + desktop sidebar. */
(function () {
  "use strict";

  const body = document.body;
  const root = body.dataset.root || ".";
  const currentDay = body.dataset.day || "";
  const drawer = document.getElementById("archive-drawer");
  const lists = document.querySelectorAll(".day-list");
  const todayLinks = document.querySelectorAll(".today-link");

  function todayIST() {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date());
      const p = {};
      parts.forEach(function (x) { p[x.type] = x.value; });
      return p.year + "-" + p.month + "-" + p.day;
    } catch (e) {
      return "";
    }
  }

  function setOpen(open) {
    if (!drawer) return;
    drawer.classList.toggle("open", open);
    body.style.overflow = open ? "hidden" : "";
  }

  const openBtn = document.getElementById("archive-open");
  const closeBtn = document.getElementById("archive-close");
  const backdrop = document.getElementById("archive-backdrop");
  if (openBtn) openBtn.addEventListener("click", function () { setOpen(true); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); });
  if (backdrop) backdrop.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });

  const todayIso = todayIST();
  todayLinks.forEach(function (link) {
    if (currentDay && currentDay === todayIso) link.classList.add("active");
  });

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function render(entries) {
    const days = entries.filter(function (e) {
      return /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") && e.date !== todayIso;
    });
    lists.forEach(function (list) {
      list.replaceChildren();
      days.forEach(function (entry) {
        const day = entry.date;
        const link = document.createElement("a");
        link.className = "day-link" + (day === currentDay ? " active" : "");
        link.href = root + "/days/" + day + ".html";
        if (entry.title) link.title = entry.title;

        const dateEl = document.createElement("span");
        dateEl.className = "day-date";
        dateEl.textContent = parseInt(day.slice(8, 10), 10) + " " +
                             months[parseInt(day.slice(5, 7), 10) - 1] + " " + day.slice(0, 4);

        const titleEl = document.createElement("span");
        titleEl.className = "day-title";
        titleEl.textContent = entry.title || "No qualifying read";

        link.appendChild(dateEl);
        link.appendChild(titleEl);
        link.addEventListener("click", function () { setOpen(false); });
        list.appendChild(link);
      });
    });
  }

  (async function init() {
    try {
      const res = await fetch(root + "/days/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error("manifest " + res.status);
      const data = await res.json();
      render(Array.isArray(data) ? data : []);
    } catch (e) {
      render([]);
    }
  })();
})();
