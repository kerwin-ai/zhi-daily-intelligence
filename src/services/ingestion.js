import { getDemoArticles } from "../providers/demoNewsProvider.js";
import { getDemoEconomicCalendar, getDemoFinancialDashboard, getUnavailableFinancialDashboard } from "../providers/financialDataProvider.js";
import { fetchRssFeed } from "../providers/rssNewsProvider.js";
import { upsertLiveSources } from "../data/liveSources.js";
import { buildAnalysisRecord, mergeAnalysisIntoEvent } from "./analysis.js";
import { deduplicateArticles, clusterArticles } from "./dedupe.js";
import { calculateRelevanceScore, inferRiskLevel, inferUrgency } from "./scoring.js";
import { getMalaysiaNow } from "./time.js";

export async function runIngestion(data, { reference = new Date(), provider = "demo" } = {}) {
  const now = getMalaysiaNow(reference);
  const profile = data.userProfiles[0];
  const watchlist = data.watchlists;
  upsertLiveSources(data, now.isoLocal);
  const { articles, sourceErrors } =
    provider === "demo" ? { articles: getDemoArticles(reference), sourceErrors: [] } : await fetchLiveArticles(data);
  const { accepted, rejected } = deduplicateArticles(data.rawArticles, articles);

  data.rawArticles.push(
    ...accepted.map((article) => ({
      ...article,
      retrievedAt: now.isoLocal
    }))
  );

  const clusters = clusterArticles(accepted);
  const createdEvents = [];

  for (const cluster of clusters) {
    const primary = cluster.articles[0];
    const source = data.sources.find((item) => item.id === primary.sourceId);
    const eventId = `evt_${stableSlug(primary.title)}_${stableSlug(primary.publishedAt?.slice(0, 10) || now.date)}`;
    if (data.newsEvents.some((event) => event.id === eventId)) continue;

    const event = {
      id: eventId,
      headline: primary.title,
      category: primary.category,
      region: primary.region,
      location: primary.location,
      sourceIds: [...new Set(cluster.articles.map((item) => item.sourceId))],
      articleIds: cluster.articles.map((item) => item.id),
      publishedAt: primary.publishedAt,
      eventAt: primary.eventAt || primary.publishedAt,
      publicationLabel: primary.publishedAt?.slice(0, 10) === now.date ? "Today" : "Earlier",
      summary: primary.summary,
      tags: primary.tags || [],
      claims: primary.claims || [],
      sourceUrl: primary.sourceUrl,
      confidence: primary.sourceType === "official" ? "High" : primary.confidence || "Medium",
      isDeveloping: primary.confidence === "Developing",
      isDemo: primary.isDemo,
      status: primary.confidence === "Developing" ? "Developing Story" : "Verified",
      urgency: inferUrgency(primary, profile, watchlist),
      riskLevel: inferRiskLevel(primary),
      sentiment: inferSentiment(primary),
      readBy: [],
      createdAt: now.isoLocal,
      updatedAt: now.isoLocal
    };
    event.relevanceScore = calculateRelevanceScore({ event, source, profile, watchlist, now: reference });

    const analysis = await buildAnalysisRecord(event, profile, now);
    data.aiAnalysis.push(analysis);
    const enriched = mergeAnalysisIntoEvent(event, analysis);
    data.newsEvents.push(enriched);
    for (const article of cluster.articles) {
      data.eventSources.push({
        id: `event_source_${eventId}_${article.id}`,
        eventId,
        articleId: article.id,
        sourceId: article.sourceId,
        sourceName: article.sourceName,
        sourceUrl: article.sourceUrl,
        publicationTime: article.publishedAt,
        claimRole: article.sourceType === "official" ? "primary" : "secondary",
        confidenceNotes: article.isDemo
          ? "Demo source. Replace with primary or reputable sources in production."
          : "Imported provider source.",
        createdAt: now.isoLocal
      });
    }
    createdEvents.push(enriched);
  }

  const dashboard = provider === "demo" ? getDemoFinancialDashboard(reference) : getUnavailableFinancialDashboard(reference);
  data.financialMarketData = dashboard.items;
  data.financialMarketDataNotice = dashboard.notice;
  data.economicCalendar = provider === "demo" ? getDemoEconomicCalendar(reference) : [];
  data.processingLogs.push({
    id: `log_ingest_${Date.now()}`,
    status: sourceErrors.length ? "completed_with_warnings" : "completed",
    message: `Ingestion completed. Accepted ${accepted.length}; rejected ${rejected.length} duplicates.${sourceErrors.length ? ` Source errors: ${sourceErrors.length}.` : ""}`,
    provider,
    sourceErrors,
    createdAt: now.isoLocal
  });

  return {
    accepted: accepted.length,
    rejected,
    createdEvents
  };
}

async function fetchLiveArticles(data) {
  const sources = data.sources.filter((source) => source.enabled !== false && source.feedUrl);
  const articles = [];
  const sourceErrors = [];

  for (const source of sources) {
    try {
      const items = await fetchRssFeed(source);
      articles.push(...items);
    } catch (error) {
      sourceErrors.push({
        sourceId: source.id,
        sourceName: source.name,
        message: error.message
      });
    }
  }

  return { articles, sourceErrors };
}

function stableSlug(value) {
  return String(value)
    .toLowerCase()
    .replace(/^demo:\s*/i, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 72);
}

function inferSentiment(article) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  if (/risk|cost|delay|pressure|compliance/.test(text)) return "Cautious";
  if (/opportunity|support|adoption|demand/.test(text)) return "Constructive";
  return "Neutral";
}
