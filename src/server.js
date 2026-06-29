import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { buildSeedData } from "./data/seed.js";
import { publicUser, readSignedToken, verifyPassword, createSessionToken, makeSignedToken } from "./services/auth.js";
import { ensureDailyBriefing, generateDailyBriefing, getLatestBriefing } from "./services/briefing.js";
import { runIngestion } from "./services/ingestion.js";
import { filterEvents, searchArchive } from "./services/search.js";
import { startLocalScheduler } from "./services/scheduler.js";
import { getMalaysiaNow } from "./services/time.js";
import { JsonStore } from "./storage/jsonStore.js";
import { clearCookie, parseCookies, readJson, routeParam, sendJson, sendNoContent, serveStatic, setCookie } from "./utils/http.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../public");
const store = new JsonStore(config.dataFile, () => buildSeedData());
const sessions = new Map();

await store.load();
await bootstrapData();
startLocalScheduler(store);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    await serveStatic(req, res, publicDir);
  } catch (error) {
    console.error(error);
    sendJson(res, 500, {
      error: "Internal server error",
      message: process.env.NODE_ENV === "production" ? "Unexpected error" : error.message
    });
  }
});

server.listen(config.port, () => {
  console.log(`${config.appName} running at http://localhost:${config.port}`);
});

async function bootstrapData() {
  await store.update(async (data) => {
    data.meta ||= {};
    data.meta.dataMode = config.dataMode;
    data.meta.demoMode = config.dataMode !== "live";
    const today = getMalaysiaNow().date;
    const hasTodayRawArticles = data.rawArticles?.some((article) =>
      String(article.publishedAt || "").startsWith(today)
    );
    if (!hasTodayRawArticles || !data.newsEvents?.length) {
      await runIngestion(data, { provider: config.dataMode === "live" ? "live" : "demo" });
    }
    await ensureDailyBriefing(data, { date: today, level: "standard" });
  });
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/time") {
    sendJson(res, 200, getMalaysiaNow());
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    await login(req, res);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/auth/logout") {
    logout(req, res);
    return;
  }

  const auth = authenticate(req);
  if (!auth.user) {
    sendJson(res, 401, { error: "Authentication required" });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/auth/me") {
    sendJson(res, 200, {
      user: publicUser(auth.user),
      profile: store.data.userProfiles.find((profile) => profile.userId === auth.user.id)
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/dashboard") {
    sendJson(res, 200, dashboardPayload(auth.user, url.searchParams));
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/briefings") {
    const date = url.searchParams.get("date");
    const level = url.searchParams.get("level") || "standard";
    if (date) {
      sendJson(res, 200, {
        briefing: getLatestBriefing(store.data, { date, level }) || null
      });
      return;
    }
    sendJson(res, 200, {
      briefings: store.data.dailyBriefings
        .slice()
        .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/briefings/generate") {
    const body = await readJson(req);
    const result = await store.update(async (data) => {
      await runIngestion(data, { provider: config.dataMode === "live" ? "live" : "demo" });
      return generateDailyBriefing(data, {
        level: body.level || "standard",
        language: body.language || "en"
      });
    });
    sendJson(res, 201, { briefing: result });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/events") {
    sendJson(res, 200, {
      events: filterEvents(store.data, Object.fromEntries(url.searchParams.entries())).map((event) =>
        eventPayload(event)
      )
    });
    return;
  }

  const eventId = routeParam(url.pathname, "/api/events/");
  if (eventId) {
    if (req.method === "GET") {
      const event = store.data.newsEvents.find((item) => item.id === eventId);
      if (!event) return sendJson(res, 404, { error: "Event not found" });
      sendJson(res, 200, { event: eventPayload(event, true) });
      return;
    }
    if (req.method === "PATCH" && url.pathname.endsWith("/read")) {
      const body = await readJson(req);
      const event = await store.update((data) => {
        const item = data.newsEvents.find((candidate) => candidate.id === eventId);
        if (!item) return null;
        item.readBy ||= [];
        if (body.read === false) {
          item.readBy = item.readBy.filter((id) => id !== auth.user.id);
        } else if (!item.readBy.includes(auth.user.id)) {
          item.readBy.push(auth.user.id);
        }
        item.updatedAt = getMalaysiaNow().isoLocal;
        return item;
      });
      if (!event) return sendJson(res, 404, { error: "Event not found" });
      sendJson(res, 200, { event: eventPayload(event, true) });
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/saved-items") {
    const saved = store.data.savedItems
      .filter((item) => item.userId === auth.user.id)
      .map((item) => ({
        ...item,
        event: eventPayload(store.data.newsEvents.find((event) => event.id === item.eventId))
      }));
    sendJson(res, 200, { savedItems: saved });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/saved-items") {
    const body = await readJson(req);
    const result = await store.update((data) => {
      const exists = data.savedItems.find(
        (item) => item.userId === auth.user.id && item.eventId === body.eventId
      );
      if (exists) return exists;
      const saved = {
        id: `saved_${Date.now()}`,
        userId: auth.user.id,
        eventId: body.eventId,
        note: body.note || "",
        createdAt: getMalaysiaNow().isoLocal
      };
      data.savedItems.push(saved);
      return saved;
    });
    sendJson(res, 201, { savedItem: result });
    return;
  }

  const savedId = routeParam(url.pathname, "/api/saved-items/");
  if (savedId && req.method === "DELETE") {
    await store.update((data) => {
      data.savedItems = data.savedItems.filter(
        (item) => !(item.id === savedId && item.userId === auth.user.id)
      );
    });
    sendNoContent(res);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/watchlist") {
    sendJson(res, 200, {
      watchlist: store.data.watchlists.filter((item) => item.userId === auth.user.id)
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/watchlist") {
    const body = await readJson(req);
    const item = await store.update((data) => {
      const watch = {
        id: `watch_${Date.now()}`,
        userId: auth.user.id,
        topic: body.topic,
        enabled: body.enabled !== false,
        priority: body.priority || "standard",
        createdAt: getMalaysiaNow().isoLocal
      };
      data.watchlists.push(watch);
      return watch;
    });
    sendJson(res, 201, { item });
    return;
  }

  const watchId = routeParam(url.pathname, "/api/watchlist/");
  if (watchId) {
    if (req.method === "PATCH") {
      const body = await readJson(req);
      const item = await store.update((data) => {
        const watch = data.watchlists.find((candidate) => candidate.id === watchId && candidate.userId === auth.user.id);
        if (!watch) return null;
        Object.assign(watch, pick(body, ["topic", "enabled", "priority"]));
        return watch;
      });
      if (!item) return sendJson(res, 404, { error: "Watchlist item not found" });
      sendJson(res, 200, { item });
      return;
    }
    if (req.method === "DELETE") {
      await store.update((data) => {
        data.watchlists = data.watchlists.filter((item) => !(item.id === watchId && item.userId === auth.user.id));
      });
      sendNoContent(res);
      return;
    }
  }

  if (req.method === "GET" && url.pathname === "/api/alerts") {
    sendJson(res, 200, {
      alerts: store.data.alerts
        .filter((alert) => alert.userId === auth.user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    });
    return;
  }

  const alertId = routeParam(url.pathname, "/api/alerts/");
  if (alertId && req.method === "PATCH") {
    const body = await readJson(req);
    const alert = await store.update((data) => {
      const item = data.alerts.find((candidate) => candidate.id === alertId && candidate.userId === auth.user.id);
      if (!item) return null;
      Object.assign(item, pick(body, ["read"]));
      return item;
    });
    if (!alert) return sendJson(res, 404, { error: "Alert not found" });
    sendJson(res, 200, { alert });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/notification-preferences") {
    sendJson(res, 200, {
      preferences: store.data.notificationPreferences.find((pref) => pref.userId === auth.user.id)
    });
    return;
  }

  if (req.method === "PATCH" && url.pathname === "/api/notification-preferences") {
    const body = await readJson(req);
    const preferences = await store.update((data) => {
      const pref = data.notificationPreferences.find((item) => item.userId === auth.user.id);
      if (!pref) return null;
      Object.assign(pref, pick(body, ["emailEnabled", "inAppEnabled", "levels", "quietHoursStart", "quietHoursEnd"]));
      pref.updatedAt = getMalaysiaNow().isoLocal;
      return pref;
    });
    sendJson(res, 200, { preferences });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/financial/dashboard") {
    sendJson(res, 200, {
      items: store.data.financialMarketData,
      notice: store.data.financialMarketDataNotice || "",
      timestamp: getMalaysiaNow().isoLocal,
      delayed: true,
      demoMode: store.data.meta.demoMode
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/economic-calendar") {
    sendJson(res, 200, { items: store.data.economicCalendar });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/archive/search") {
    sendJson(res, 200, { results: searchArchive(store.data, url.searchParams.get("q") || "") });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/admin/sources") {
    sendJson(res, 200, { sources: store.data.sources, categories: store.data.sourceCategories });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/admin/sources") {
    const body = await readJson(req);
    const source = await store.update((data) => {
      const now = getMalaysiaNow().isoLocal;
      const item = {
        id: `src_${Date.now()}`,
        name: body.name,
        url: body.url,
        feedUrl: body.feedUrl || "",
        type: body.type || "media",
        categoryId: body.categoryId || "cat_malaysia",
        authorityScore: Number(body.authorityScore || 70),
        country: body.country || "Malaysia",
        language: body.language || "en",
        enabled: body.enabled !== false,
        notes: body.notes || "",
        createdAt: now,
        updatedAt: now
      };
      data.sources.push(item);
      return item;
    });
    sendJson(res, 201, { source });
    return;
  }

  const sourceId = routeParam(url.pathname, "/api/admin/sources/");
  if (sourceId && req.method === "PATCH") {
    const body = await readJson(req);
    const source = await store.update((data) => {
      const item = data.sources.find((candidate) => candidate.id === sourceId);
      if (!item) return null;
      Object.assign(item, pick(body, ["name", "url", "feedUrl", "type", "categoryId", "authorityScore", "country", "language", "enabled", "notes"]));
      if (body.authorityScore !== undefined) item.authorityScore = Number(body.authorityScore);
      item.updatedAt = getMalaysiaNow().isoLocal;
      return item;
    });
    if (!source) return sendJson(res, 404, { error: "Source not found" });
    sendJson(res, 200, { source });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/admin/ingest") {
    const result = await store.update((data) => runIngestion(data, { provider: config.dataMode === "live" ? "live" : "demo" }));
    sendJson(res, 202, { result });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/admin/status") {
    sendJson(res, 200, {
      counts: {
        sources: store.data.sources.length,
        rawArticles: store.data.rawArticles.length,
        events: store.data.newsEvents.length,
        briefings: store.data.dailyBriefings.length,
        alerts: store.data.alerts.length
      },
      logs: store.data.processingLogs.slice(-20).reverse(),
      meta: store.data.meta
    });
    return;
  }

  if (req.method === "PATCH" && url.pathname === "/api/admin/profile") {
    const body = await readJson(req);
    const profile = await store.update((data) => {
      const item = data.userProfiles.find((candidate) => candidate.userId === auth.user.id);
      if (!item) return null;
      Object.assign(item, pick(body, ["companies", "industries", "interests", "roleTitle", "country", "timezone"]));
      item.updatedAt = getMalaysiaNow().isoLocal;
      return item;
    });
    sendJson(res, 200, { profile });
    return;
  }

  sendJson(res, 404, { error: "API route not found" });
}

async function login(req, res) {
  const body = await readJson(req);
  const user = store.data.users.find((candidate) => candidate.email.toLowerCase() === String(body.email || "").toLowerCase());
  if (!user || !verifyPassword(body.password || "", user.passwordHash)) {
    sendJson(res, 401, { error: "Invalid email or password" });
    return;
  }
  const rawToken = createSessionToken();
  const signed = makeSignedToken(rawToken);
  sessions.set(rawToken, {
    userId: user.id,
    createdAt: Date.now()
  });
  sendJson(
    res,
    200,
    {
      user: publicUser(user),
      profile: store.data.userProfiles.find((profile) => profile.userId === user.id)
    },
    {
      "Set-Cookie": setCookie("zhi_session", signed, {
        maxAge: 60 * 60 * 12,
        secure: process.env.NODE_ENV === "production"
      })
    }
  );
}

function logout(req, res) {
  const cookies = parseCookies(req.headers.cookie || "");
  const raw = readSignedToken(cookies.zhi_session);
  if (raw) sessions.delete(raw);
  sendJson(res, 200, { ok: true }, { "Set-Cookie": clearCookie("zhi_session") });
}

function authenticate(req) {
  const cookies = parseCookies(req.headers.cookie || "");
  const raw = readSignedToken(cookies.zhi_session);
  if (!raw) return {};
  const session = sessions.get(raw);
  if (!session) return {};
  const user = store.data.users.find((candidate) => candidate.id === session.userId);
  return { user, session };
}

function dashboardPayload(user, params) {
  const date = params.get("date") || getMalaysiaNow().date;
  const level = params.get("level") || "standard";
  const language = params.get("language") || "en";
  const briefing =
    getLatestBriefing(store.data, { date, level }) ||
    store.data.dailyBriefings.slice().sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))[0] ||
    null;
  return {
    time: getMalaysiaNow(),
    app: {
      name: config.appName,
      tagline: config.tagline,
      dataMode: store.data.meta.dataMode,
      demoMode: store.data.meta.demoMode,
      notice: store.data.meta.notice
    },
    user: publicUser(user),
    profile: store.data.userProfiles.find((profile) => profile.userId === user.id),
    briefing,
    language,
    events: filterEvents(store.data, {}).map((event) => eventPayload(event)),
    topEvents: (briefing?.topFive || [])
      .map((id) => store.data.newsEvents.find((event) => event.id === id))
      .filter(Boolean)
      .map((event) => eventPayload(event)),
    alerts: store.data.alerts.filter((alert) => alert.userId === user.id).slice(-10).reverse(),
    financialDashboard: {
      items: store.data.financialMarketData,
      notice: store.data.financialMarketDataNotice,
      delayed: true,
      timestamp: getMalaysiaNow().isoLocal
    },
    economicCalendar: store.data.economicCalendar,
    watchlist: store.data.watchlists.filter((item) => item.userId === user.id),
    sources: store.data.sources
  };
}

function eventPayload(event, includeSources = false) {
  if (!event) return null;
  const payload = {
    ...event,
    demoLabel: event.isDemo ? "Demo data" : "Verified source data"
  };
  if (includeSources) {
    payload.sources = store.data.eventSources.filter((source) => source.eventId === event.id);
    payload.analysis = store.data.aiAnalysis.find((analysis) => analysis.eventId === event.id) || null;
  }
  return payload;
}

function pick(source, keys) {
  return Object.fromEntries(
    keys.filter((key) => source[key] !== undefined).map((key) => [key, source[key]])
  );
}
