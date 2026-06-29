const state = {
  user: null,
  profile: null,
  dashboard: null,
  route: location.hash.replace("#", "") || "dashboard",
  level: localStorage.getItem("zhi_level") || "standard",
  language: localStorage.getItem("zhi_language") || "en",
  theme: localStorage.getItem("zhi_theme") || "dark",
  date: "",
  lastEvents: []
};

const labels = {
  en: {
    dashboard: "Dashboard",
    malaysia: "Malaysia",
    international: "International",
    finance: "Finance",
    watchlist: "Watchlist",
    archive: "Archive",
    saved: "Saved",
    admin: "Admin",
    generate: "Generate briefing",
    refresh: "Refresh intelligence",
    search: "Search",
    all: "All",
    open: "Open",
    save: "Save",
    read: "Read",
    unread: "Unread",
    noItems: "No items found."
  },
  zh: {
    dashboard: "仪表板",
    malaysia: "马来西亚",
    international: "国际",
    finance: "财经",
    watchlist: "关注清单",
    archive: "档案",
    saved: "已保存",
    admin: "管理",
    generate: "生成简报",
    refresh: "更新情报",
    search: "搜索",
    all: "全部",
    open: "打开",
    save: "保存",
    read: "已读",
    unread: "未读",
    noItems: "没有项目。"
  },
  ms: {
    dashboard: "Papan Utama",
    malaysia: "Malaysia",
    international: "Antarabangsa",
    finance: "Kewangan",
    watchlist: "Senarai Pantau",
    archive: "Arkib",
    saved: "Disimpan",
    admin: "Admin",
    generate: "Jana taklimat",
    refresh: "Muat semula",
    search: "Cari",
    all: "Semua",
    open: "Buka",
    save: "Simpan",
    read: "Dibaca",
    unread: "Belum dibaca",
    noItems: "Tiada item."
  }
};

const navItems = [
  ["dashboard", "dashboard"],
  ["malaysia", "malaysia"],
  ["international", "international"],
  ["finance", "finance"],
  ["watchlist", "watchlist"],
  ["archive", "archive"],
  ["saved", "saved"],
  ["admin", "admin"]
];

document.body.dataset.theme = state.theme;
document.querySelector("#language-select").value = state.language;

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const result = await api("/api/auth/login", {
      method: "POST",
      body: {
        email: form.get("email"),
        password: form.get("password")
      }
    });
    state.user = result.user;
    state.profile = result.profile;
    await loadDashboard();
    showApp();
  } catch (error) {
    document.querySelector("#login-error").textContent = error.message;
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST" });
  state.user = null;
  state.dashboard = null;
  showLogin();
});

document.querySelector("#theme-toggle").addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  localStorage.setItem("zhi_theme", state.theme);
  document.body.dataset.theme = state.theme;
});

document.querySelector("#language-select").addEventListener("change", async (event) => {
  state.language = event.target.value;
  localStorage.setItem("zhi_language", state.language);
  await loadDashboard();
  render();
});

window.addEventListener("hashchange", () => {
  state.route = location.hash.replace("#", "") || "dashboard";
  render();
});

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "set-level") {
    state.level = id;
    localStorage.setItem("zhi_level", state.level);
    await loadDashboard();
    render();
  }

  if (action === "generate-briefing") {
    await api("/api/briefings/generate", {
      method: "POST",
      body: { level: state.level, language: state.language }
    });
    await loadDashboard();
    render();
  }

  if (action === "refresh-ingest") {
    await api("/api/admin/ingest", { method: "POST" });
    await loadDashboard();
    render();
  }

  if (action === "open-event") {
    await openEvent(id);
  }

  if (action === "save-event") {
    await api("/api/saved-items", { method: "POST", body: { eventId: id } });
    button.textContent = "Saved";
  }

  if (action === "mark-read") {
    await api(`/api/events/${id}/read`, { method: "PATCH", body: { read: true } });
    await loadDashboard();
    render();
  }

  if (action === "close-modal") {
    closeModal();
  }

  if (action === "toggle-watch") {
    const enabled = button.dataset.enabled !== "true";
    await api(`/api/watchlist/${id}`, { method: "PATCH", body: { enabled } });
    renderWatchlist();
  }

  if (action === "delete-watch") {
    await api(`/api/watchlist/${id}`, { method: "DELETE" });
    renderWatchlist();
  }

  if (action === "toggle-source") {
    const enabled = button.dataset.enabled !== "true";
    await api(`/api/admin/sources/${id}`, { method: "PATCH", body: { enabled } });
    renderAdmin();
  }

  if (action === "mark-alert-read") {
    await api(`/api/alerts/${id}`, { method: "PATCH", body: { read: true } });
    await loadDashboard();
    render();
  }
});

document.addEventListener("submit", async (event) => {
  if (event.target.id === "event-filter-form") {
    event.preventDefault();
    await renderEventsPage(event.target.dataset.region || "");
  }

  if (event.target.id === "watch-form") {
    event.preventDefault();
    const form = new FormData(event.target);
    await api("/api/watchlist", {
      method: "POST",
      body: { topic: form.get("topic"), priority: form.get("priority") }
    });
    event.target.reset();
    renderWatchlist();
  }

  if (event.target.id === "archive-form") {
    event.preventDefault();
    await renderArchive();
  }

  if (event.target.id === "source-form") {
    event.preventDefault();
    const form = new FormData(event.target);
    await api("/api/admin/sources", {
      method: "POST",
      body: Object.fromEntries(form.entries())
    });
    event.target.reset();
    renderAdmin();
  }
});

boot();

async function boot() {
  try {
    const result = await api("/api/auth/me");
    state.user = result.user;
    state.profile = result.profile;
    await loadDashboard();
    showApp();
  } catch {
    showLogin();
  }
}

async function api(path, options = {}) {
  const init = {
    method: options.method || "GET",
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    credentials: "same-origin",
    body: options.body ? JSON.stringify(options.body) : undefined
  };
  const response = await fetch(path, init);
  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(payload.error || payload.message || "Request failed");
  }
  return payload;
}

async function loadDashboard() {
  const params = new URLSearchParams({
    level: state.level,
    language: state.language
  });
  if (state.date) params.set("date", state.date);
  state.dashboard = await api(`/api/dashboard?${params}`);
  state.profile = state.dashboard.profile;
}

function showLogin() {
  document.querySelector("#login-screen").classList.remove("is-hidden");
  document.querySelector("#app-shell").classList.add("is-hidden");
}

function showApp() {
  document.querySelector("#login-screen").classList.add("is-hidden");
  document.querySelector("#app-shell").classList.remove("is-hidden");
  render();
}

function render() {
  renderNav();
  const title = t(state.route);
  document.querySelector("#page-title").textContent = title;
  document.querySelector("#verified-date").textContent =
    state.dashboard?.time?.displayDate
      ? `${state.dashboard.time.displayDate} | ${state.dashboard.time.displayTime}`
      : "Asia/Kuala_Lumpur";

  if (state.route === "dashboard") renderDashboard();
  if (state.route === "malaysia") renderEventsPage("Malaysia");
  if (state.route === "international") renderEventsPage("International");
  if (state.route === "finance") renderFinance();
  if (state.route === "watchlist") renderWatchlist();
  if (state.route === "archive") renderArchive();
  if (state.route === "saved") renderSaved();
  if (state.route === "admin") renderAdmin();
}

function renderNav() {
  document.querySelector("#nav").innerHTML = navItems
    .map(
      ([route, label]) =>
        `<a class="${state.route === route ? "is-active" : ""}" href="#${route}">${escapeHtml(t(label))}</a>`
    )
    .join("");
}

function renderDashboard() {
  const dashboard = state.dashboard;
  const briefing = dashboard.briefing;
  const eventsById = mapEvents(dashboard.events.concat(dashboard.topEvents));
  const topEvents = dashboard.topEvents.length ? dashboard.topEvents : dashboard.events.slice(0, 5);
  const translatedSummary =
    briefing?.translations?.[state.language] || briefing?.sections?.oneMinuteSummary || "";

  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      ${dashboard.app.demoMode ? demoBanner(dashboard.app.notice) : ""}
      <section class="hero-panel">
        <div>
          <p class="eyebrow">Kerwin Ng | iExpress</p>
          <h1>Zhi Daily Intelligence</h1>
          <p class="briefing-copy">${escapeHtml(translatedSummary)}</p>
        </div>
        <div class="toolbar">
          <label>Date
            <input id="briefing-date" type="date" value="${escapeHtml(briefing?.date || dashboard.time.date)}" />
          </label>
          <div>
            <span class="meta">Briefing depth</span>
            <div class="segmented" role="group">
              ${levelButton("essential", "Essential")}
              ${levelButton("standard", "Standard")}
              ${levelButton("comprehensive", "Comprehensive")}
            </div>
          </div>
          <button class="primary-action" type="button" data-action="generate-briefing">${escapeHtml(t("generate"))}</button>
        </div>
      </section>

      <section class="metric-grid">
        ${metric("Verified Date", briefing?.verifiedDate || dashboard.time.displayDate)}
        ${metric("Last Updated", briefing?.lastUpdated || dashboard.time.isoLocal)}
        ${metric("Business Sentiment", briefing?.overallBusinessSentiment || "Pending")}
        ${metric("Risk Level", briefing?.overallRiskLevel || "Pending", riskClass(briefing?.overallRiskLevel))}
      </section>

      <section class="grid-two">
        <div class="panel">
          <div class="panel-header">
            <h3>Five Most Important Developments</h3>
            <button class="ghost-button" type="button" data-action="refresh-ingest">${escapeHtml(t("refresh"))}</button>
          </div>
          <div class="event-list">${topEvents.map((event) => eventCard(event)).join("") || emptyState()}</div>
        </div>
        <div class="panel">
          <h3>Alerts</h3>
          <ul class="mini-list">${dashboard.alerts.map(alertItem).join("") || `<li>${escapeHtml(t("noItems"))}</li>`}</ul>
        </div>
      </section>

      <section class="panel">
        <div class="panel-header"><h3>What Kerwin Should Know</h3></div>
        <div class="event-list">
          ${(briefing?.sections?.whatKerwinShouldKnow || [])
            .map((item) => knowCard(item, eventsById[item.eventId]))
            .join("") || emptyState()}
        </div>
      </section>

      <section class="panel">
        <div class="panel-header"><h3>Today's Action Board</h3></div>
        ${actionBoard(briefing?.sections?.actionBoard, eventsById)}
      </section>

      <section class="grid-two">
        <div class="panel">
          <div class="panel-header"><h3>Financial Dashboard</h3><span class="meta">Delayed | ${escapeHtml(dashboard.financialDashboard.timestamp)}</span></div>
          ${marketGrid(dashboard.financialDashboard)}
        </div>
        <div class="panel">
          <h3>Memory Points</h3>
          <ul class="mini-list">${(briefing?.sections?.memoryPoints || []).map(memoryItem).join("") || `<li>${escapeHtml(t("noItems"))}</li>`}</ul>
        </div>
      </section>
    </section>
  `;

  document.querySelector("#briefing-date").addEventListener("change", async (event) => {
    state.date = event.target.value;
    await loadDashboard();
    renderDashboard();
  });
}

async function renderEventsPage(region) {
  const form = document.querySelector("#event-filter-form");
  const params = new URLSearchParams();
  if (region) params.set("region", region);
  if (form) {
    const data = new FormData(form);
    for (const [key, value] of data.entries()) {
      if (value) params.set(key, value);
    }
  }
  const result = await api(`/api/events?${params}`);
  state.lastEvents = result.events;
  const categories = unique(state.dashboard.events.map((event) => event.category));
  const sources = state.dashboard.sources;
  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      <form id="event-filter-form" class="filters" data-region="${escapeHtml(region)}">
        <label>${escapeHtml(t("search"))}
          <input name="query" type="search" placeholder="policy, logistics, ringgit" />
        </label>
        <label>Category
          <select name="category">
            <option value="">${escapeHtml(t("all"))}</option>
            ${categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}
          </select>
        </label>
        <label>Urgency
          <select name="urgency">
            <option value="">${escapeHtml(t("all"))}</option>
            <option>Act Now</option>
            <option>Watch Closely</option>
            <option>For Awareness</option>
          </select>
        </label>
        <label>Source
          <select name="source">
            <option value="">${escapeHtml(t("all"))}</option>
            ${sources.map((source) => `<option value="${escapeHtml(source.id)}">${escapeHtml(source.name)}</option>`).join("")}
          </select>
        </label>
        <button class="primary-action" type="submit">${escapeHtml(t("search"))}</button>
      </form>
      <div class="event-list">${result.events.map((event) => eventCard(event)).join("") || emptyState()}</div>
    </section>
  `;
}

function renderFinance() {
  const dashboard = state.dashboard;
  const financeEvents = dashboard.events.filter((event) =>
    /ringgit|fuel|interest|market|consumer|cost|financial|economy/i.test(
      `${event.category} ${event.tags.join(" ")} ${event.headline}`
    )
  );
  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      ${dashboard.app.demoMode ? demoBanner(dashboard.financialDashboard.notice) : ""}
      <section class="panel">
        <div class="panel-header"><h3>Market Snapshot</h3><span class="meta">${escapeHtml(dashboard.financialDashboard.timestamp)}</span></div>
        ${marketGrid(dashboard.financialDashboard)}
      </section>
      <section class="grid-two">
        <div class="panel">
          <h3>Financial Events</h3>
          <div class="event-list">${financeEvents.map(eventCard).join("") || emptyState()}</div>
        </div>
        <div class="panel">
          <h3>Economic Calendar</h3>
          <ul class="mini-list">${dashboard.economicCalendar.map(calendarItem).join("")}</ul>
        </div>
      </section>
    </section>
  `;
}

async function renderWatchlist() {
  const result = await api("/api/watchlist");
  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      <section class="panel">
        <form id="watch-form" class="toolbar">
          <label>Topic
            <input name="topic" required placeholder="New topic" />
          </label>
          <label>Priority
            <select name="priority">
              <option value="standard">Standard</option>
              <option value="high">High</option>
            </select>
          </label>
          <button class="primary-action" type="submit">Add</button>
        </form>
      </section>
      <section class="panel">
        <div class="event-list">
          ${result.watchlist
            .map(
              (item) => `
                <article class="event-card">
                  <div class="event-topline">
                    <span class="pill ${item.priority === "high" ? "green" : "blue"}">${escapeHtml(item.priority)}</span>
                    <span class="pill ${item.enabled ? "green" : "amber"}">${item.enabled ? "Enabled" : "Paused"}</span>
                  </div>
                  <h3>${escapeHtml(item.topic)}</h3>
                  <div class="event-actions">
                    <button class="chip-button" type="button" data-action="toggle-watch" data-id="${escapeHtml(item.id)}" data-enabled="${item.enabled}">${item.enabled ? "Pause" : "Enable"}</button>
                    <button class="chip-button" type="button" data-action="delete-watch" data-id="${escapeHtml(item.id)}">Delete</button>
                  </div>
                </article>`
            )
            .join("")}
        </div>
      </section>
    </section>
  `;
}

async function renderArchive() {
  const existing = document.querySelector("#archive-query");
  const query = existing?.value || "";
  const [briefings, results] = await Promise.all([
    api("/api/briefings"),
    query ? api(`/api/archive/search?q=${encodeURIComponent(query)}`) : Promise.resolve({ results: [] })
  ]);
  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      <section class="panel">
        <form id="archive-form" class="toolbar">
          <label>${escapeHtml(t("search"))}
            <input id="archive-query" name="q" type="search" value="${escapeHtml(query)}" placeholder="search archive" />
          </label>
          <button class="primary-action" type="submit">${escapeHtml(t("search"))}</button>
        </form>
      </section>
      <section class="grid-two">
        <div class="panel">
          <h3>Search Results</h3>
          <ul class="mini-list">${results.results.map(searchResult).join("") || `<li>${escapeHtml(t("noItems"))}</li>`}</ul>
        </div>
        <div class="panel">
          <h3>Briefing Archive</h3>
          <ul class="mini-list">${briefings.briefings.map(briefingItem).join("")}</ul>
        </div>
      </section>
    </section>
  `;
}

async function renderSaved() {
  const result = await api("/api/saved-items");
  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      <div class="event-list">
        ${result.savedItems.map((item) => item.event ? eventCard(item.event) : "").join("") || emptyState()}
      </div>
    </section>
  `;
}

async function renderAdmin() {
  const [sources, status] = await Promise.all([
    api("/api/admin/sources"),
    api("/api/admin/status")
  ]);
  document.querySelector("#app").innerHTML = `
    <section class="workspace">
      <section class="metric-grid">
        ${metric("Sources", status.counts.sources)}
        ${metric("Raw Articles", status.counts.rawArticles)}
        ${metric("Events", status.counts.events)}
        ${metric("Alerts", status.counts.alerts)}
      </section>
      <section class="admin-grid">
        <div class="panel">
          <div class="panel-header">
            <h3>Source Management</h3>
            <button class="ghost-button" type="button" data-action="refresh-ingest">${escapeHtml(t("refresh"))}</button>
          </div>
          <form id="source-form" class="form-grid">
            <label>Name<input name="name" required /></label>
            <label>URL<input name="url" type="url" required /></label>
            <label>Feed URL<input name="feedUrl" type="url" /></label>
            <label>Type
              <select name="type">
                <option value="official">Official</option>
                <option value="media">Media</option>
                <option value="provider">Provider</option>
              </select>
            </label>
            <label>Authority<input name="authorityScore" type="number" min="1" max="100" value="75" /></label>
            <label>Country<input name="country" value="Malaysia" /></label>
            <button class="primary-action wide" type="submit">Add Source</button>
          </form>
        </div>
        <div class="panel">
          <h3>Processing Logs</h3>
          <ul class="mini-list">${status.logs.map((log) => `<li><strong>${escapeHtml(log.status)}</strong> ${escapeHtml(log.message)} <span class="meta">${escapeHtml(log.createdAt)}</span></li>`).join("")}</ul>
        </div>
      </section>
      <section class="panel">
        <div class="event-list">
          ${sources.sources.map(sourceRow).join("")}
        </div>
      </section>
    </section>
  `;
}

async function openEvent(id) {
  const result = await api(`/api/events/${id}`);
  const event = result.event;
  document.querySelector("#modal-root").innerHTML = `
    <div class="modal-backdrop">
      <article class="modal-panel">
        <header class="modal-header">
          <div>
            <p class="eyebrow">${escapeHtml(event.category)} | ${escapeHtml(event.location)}</p>
            <h2>${escapeHtml(event.headline)}</h2>
          </div>
          <button class="icon-button" type="button" data-action="close-modal">x</button>
        </header>
        <div class="pill-row">
          ${pill(event.confidence, confidenceClass(event.confidence))}
          ${pill(event.urgency, urgencyClass(event.urgency))}
          ${pill(`Score ${event.relevanceScore}`, "blue")}
          ${event.isDemo ? pill("Demo data", "amber") : ""}
          ${pill(event.status || "Verified", event.status === "Developing Story" ? "amber" : "green")}
        </div>
        <p class="briefing-copy">${escapeHtml(event.summary)}</p>
        <div class="detail-grid">
          ${detailBox("What happened", event.whatHappened)}
          ${detailBox("Why it happened", event.whyItHappened)}
          ${detailBox("Why now", event.whyNow)}
          ${detailBox("Immediate impact", event.immediateImpact)}
          ${detailBox("Second-order effect", event.secondOrderEffect)}
          ${detailBox("Malaysia impact", event.malaysiaImpact)}
          ${detailBox("Kerwin and iExpress", event.kerwinImpact)}
          ${detailBox("Opportunity", event.opportunity)}
          ${detailBox("Risk", event.risk)}
          ${detailBox("Recommended response", event.recommendedAction)}
        </div>
        <section class="panel">
          <h3>Sources</h3>
          <ul class="mini-list">
            ${event.sources
              .map(
                (source) => `<li><a href="${escapeAttr(source.sourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(source.sourceName)}</a> <span class="meta">${escapeHtml(source.publicationTime)} | ${escapeHtml(source.claimRole)}</span></li>`
              )
              .join("")}
          </ul>
        </section>
      </article>
    </div>
  `;
}

function closeModal() {
  document.querySelector("#modal-root").innerHTML = "";
}

function eventCard(event) {
  if (!event) return "";
  return `
    <article class="event-card">
      <div class="event-topline">
        ${pill(event.region, event.region === "Malaysia" ? "blue" : "")}
        ${pill(event.urgency, urgencyClass(event.urgency))}
        ${pill(event.confidence, confidenceClass(event.confidence))}
        ${event.isDemo ? pill("Demo", "amber") : ""}
        ${pill(`Score ${event.relevanceScore}`, "blue")}
      </div>
      <h3>${escapeHtml(event.headline)}</h3>
      <p>${escapeHtml(event.summary)}</p>
      <div class="pill-row">${(event.tags || []).slice(0, 5).map((tag) => pill(tag)).join("")}</div>
      <div class="event-actions">
        <button class="chip-button" type="button" data-action="open-event" data-id="${escapeHtml(event.id)}">${escapeHtml(t("open"))}</button>
        <button class="chip-button" type="button" data-action="save-event" data-id="${escapeHtml(event.id)}">${escapeHtml(t("save"))}</button>
        <button class="chip-button" type="button" data-action="mark-read" data-id="${escapeHtml(event.id)}">${escapeHtml(t("read"))}</button>
        <a class="chip-button" href="${escapeAttr(event.sourceUrl)}" target="_blank" rel="noreferrer">Source</a>
      </div>
    </article>
  `;
}

function knowCard(item, event) {
  return `
    <article class="event-card">
      <div class="event-topline">${event ? pill(event.urgency, urgencyClass(event.urgency)) : ""}</div>
      <h3>${escapeHtml(item.issue)}</h3>
      <p>${escapeHtml(item.businessImplication || "")}</p>
      <div class="detail-grid">
        ${detailBox("Opportunity", item.opportunity)}
        ${detailBox("Risk", item.risk)}
      </div>
      ${event ? `<button class="chip-button" type="button" data-action="open-event" data-id="${escapeHtml(event.id)}">${escapeHtml(t("open"))}</button>` : ""}
    </article>
  `;
}

function actionBoard(board, eventsById) {
  const columns = [
    ["actToday", "Act Today", "red"],
    ["monitorThisWeek", "Monitor This Week", "amber"],
    ["exploreFurther", "Explore Further", "green"],
    ["noActionRequired", "No Action Required", ""]
  ];
  return `
    <div class="action-board">
      ${columns
        .map(([key, title, color]) => {
          const items = (board?.[key] || []).map((id) => eventsById[id]).filter(Boolean);
          return `<div class="board-column">
            <h4>${pill(title, color)}</h4>
            <ul class="mini-list">${items.map((event) => `<li>${escapeHtml(stripDemo(event.headline))}</li>`).join("") || `<li>${escapeHtml(t("noItems"))}</li>`}</ul>
          </div>`;
        })
        .join("")}
    </div>
  `;
}

function marketGrid(financialDashboard) {
  return `
    <p class="meta">${escapeHtml(financialDashboard.notice || "")}</p>
    <div class="market-grid">
      ${(financialDashboard.items || [])
        .map(
          (item) => `
            <div class="market-item">
              <span class="meta">${escapeHtml(item.assetClass)}</span>
              <strong>${escapeHtml(item.symbol)}</strong>
              <div>${escapeHtml(item.value)} <span class="meta">${escapeHtml(item.change)}</span></div>
            </div>`
        )
        .join("")}
    </div>
  `;
}

function metric(label, value, color = "") {
  return `<div class="metric-card"><span>${escapeHtml(label)}</span><strong class="${color}">${escapeHtml(String(value ?? ""))}</strong></div>`;
}

function pill(text, color = "") {
  return `<span class="pill ${color}">${escapeHtml(String(text || ""))}</span>`;
}

function detailBox(title, value) {
  return `<div class="detail-box"><h4>${escapeHtml(title)}</h4><p>${escapeHtml(value || "No direct action required.")}</p></div>`;
}

function demoBanner(text) {
  return `<div class="demo-banner"><strong>Demo mode</strong><span>${escapeHtml(text || "Connect approved providers for live intelligence.")}</span></div>`;
}

function alertItem(alert) {
  return `<li>
    ${pill(alert.level, alert.level === "High" ? "red" : "amber")}
    <strong>${escapeHtml(alert.title)}</strong>
    <div class="meta">${escapeHtml(alert.recommendedResponse || "")}</div>
    ${alert.read ? "" : `<button class="chip-button" type="button" data-action="mark-alert-read" data-id="${escapeHtml(alert.id)}">Mark read</button>`}
  </li>`;
}

function memoryItem(item) {
  return `<li><strong>${escapeHtml(item.whatHappened)}</strong><br /><span class="meta">${escapeHtml(item.whatToRemember)}</span></li>`;
}

function calendarItem(item) {
  return `<li>${pill(item.urgency, urgencyClass(item.urgency))} <strong>${escapeHtml(item.title)}</strong><br /><span class="meta">${escapeHtml(item.date)} | ${escapeHtml(item.source)}</span></li>`;
}

function searchResult(item) {
  return `<li><strong>${escapeHtml(item.type)}</strong> ${escapeHtml(item.title)} <span class="meta">${escapeHtml(item.date)}</span></li>`;
}

function briefingItem(briefing) {
  return `<li><strong>${escapeHtml(briefing.title)}</strong><br /><span class="meta">${escapeHtml(briefing.level)} | ${escapeHtml(briefing.lastUpdated)}</span></li>`;
}

function sourceRow(source) {
  return `
    <article class="source-row">
      <div>
        <strong>${escapeHtml(source.name)}</strong>
        <div class="meta">${escapeHtml(source.url)}</div>
      </div>
      ${pill(source.type, source.type === "official" ? "green" : "blue")}
      ${pill(`Authority ${source.authorityScore}`, "blue")}
      <button class="chip-button" type="button" data-action="toggle-source" data-id="${escapeHtml(source.id)}" data-enabled="${source.enabled}">${source.enabled ? "Disable" : "Enable"}</button>
    </article>
  `;
}

function levelButton(level, label) {
  return `<button class="${state.level === level ? "is-active" : ""}" type="button" data-action="set-level" data-id="${level}">${escapeHtml(label)}</button>`;
}

function emptyState() {
  return `<div class="empty-state">${escapeHtml(t("noItems"))}</div>`;
}

function mapEvents(events) {
  return Object.fromEntries(events.filter(Boolean).map((event) => [event.id, event]));
}

function unique(items) {
  return [...new Set(items.filter(Boolean))].sort();
}

function t(key) {
  return labels[state.language]?.[key] || labels.en[key] || key;
}

function stripDemo(value) {
  return String(value || "").replace(/^DEMO:\s*/i, "");
}

function urgencyClass(value) {
  if (value === "Act Now" || value === "High" || value === "Critical") return "red";
  if (value === "Watch Closely" || value === "Medium") return "amber";
  return "green";
}

function confidenceClass(value) {
  if (value === "High") return "green";
  if (value === "Medium") return "blue";
  return "amber";
}

function riskClass(value) {
  if (value === "High") return "red";
  if (value === "Medium") return "amber";
  return "green";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(value) {
  return escapeHtml(value || "#");
}
