import { generateAlertsForEvents } from "./alerts.js";
import { riskScore } from "./scoring.js";
import { getMalaysiaNow, todayMalaysiaDate } from "./time.js";

export function getLatestBriefing(data, { date = todayMalaysiaDate(), level = "standard" } = {}) {
  return data.dailyBriefings
    .filter((briefing) => briefing.date === date && briefing.level === level)
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))[0];
}

export async function ensureDailyBriefing(data, options = {}) {
  const existing = getLatestBriefing(data, options);
  if (existing) return existing;
  return generateDailyBriefing(data, options);
}

export async function generateDailyBriefing(data, { reference = new Date(), level = "standard", language = "en" } = {}) {
  const now = getMalaysiaNow(reference);
  const events = selectEvents(data.newsEvents, level);
  const malaysiaEvents = events.filter((event) => event.region === "Malaysia");
  const internationalEvents = events.filter((event) => event.region !== "Malaysia");
  const risks = events.map((event) => riskScore(event.riskLevel));
  const overallRisk = risks.length ? averageRisk(risks) : "Low";
  const sentiment = overallSentiment(events);
  const actionBoard = buildActionBoard(events);
  const topFive = events.slice(0, 5).map((event) => event.id);
  const memoryPoints = events.slice(0, 5).map((event) => ({
    eventId: event.id,
    whatHappened: event.summary,
    whyItMatters: event.whyItHappened || event.whyNow,
    whatToRemember: event.recommendedAction
  }));

  const briefing = {
    id: `brief_${now.date}_${level}_${Date.now()}`,
    date: now.date,
    language,
    level,
    title: `Zhi Daily Intelligence - ${now.displayDate}`,
    verifiedDate: now.displayDate,
    currentMalaysiaTime: now.displayTime,
    lastUpdated: now.isoLocal,
    dataMode: data.meta.dataMode,
    demoMode: data.meta.demoMode,
    overallBusinessSentiment: sentiment,
    overallRiskLevel: overallRisk,
    topFive,
    sections: {
      todayAtGlance: {
        fiveMostImportantDevelopments: topFive,
        overallBusinessSentiment: sentiment,
        overallRiskLevel: overallRisk
      },
      malaysia: groupByCategory(malaysiaEvents),
      international: groupByCategory(internationalEvents),
      financialDashboard: {
        timestamp: now.isoLocal,
        delayed: true,
        notice: data.financialMarketDataNotice || "Financial data provider is not configured.",
        items: data.financialMarketData
      },
      whatKerwinShouldKnow: events.slice(0, 3).map((event) => ({
        eventId: event.id,
        issue: event.headline,
        businessImplication: event.kerwinImpact,
        opportunity: event.opportunity,
        risk: event.risk,
        recommendedResponse: event.recommendedAction
      })),
      actionBoard,
      oneMinuteSummary: buildOneMinuteSummary(events, sentiment, overallRisk),
      memoryPoints
    },
    translations: {
      en: buildOneMinuteSummary(events, sentiment, overallRisk),
      zh: "演示简报: 今日重点集中在马来西亚中小企业数码化、物流成本、平台履约需求和AI合规。请在接入实时来源后再作业务决定。",
      ms: "Taklimat demo: Fokus hari ini ialah pendigitalan PKS Malaysia, kos logistik, permintaan pemenuhan platform dan pematuhan AI. Sahkan sumber langsung sebelum membuat keputusan."
    }
  };

  data.dailyBriefings.push(briefing);
  data.briefingItems.push(
    ...events.map((event, index) => ({
      id: `brief_item_${briefing.id}_${index}`,
      briefingId: briefing.id,
      eventId: event.id,
      rank: index + 1,
      category: event.category,
      urgency: event.urgency
    }))
  );
  generateAlertsForEvents(data, { reference });
  data.processingLogs.push({
    id: `log_brief_${Date.now()}`,
    status: "completed",
    message: `Generated ${level} daily briefing with ${events.length} events.`,
    createdAt: now.isoLocal
  });
  return briefing;
}

export function selectEvents(events, level = "standard") {
  const sorted = [...events].sort((a, b) => b.relevanceScore - a.relevanceScore);
  if (level === "essential") return sorted.slice(0, 3);
  if (level === "comprehensive") return sorted.slice(0, 20);
  return sorted.slice(0, 8);
}

function groupByCategory(events) {
  return events.reduce((acc, event) => {
    acc[event.category] ||= [];
    acc[event.category].push(event.id);
    return acc;
  }, {});
}

function buildActionBoard(events) {
  return {
    actToday: events.filter((event) => event.urgency === "Act Now").map((event) => event.id),
    monitorThisWeek: events.filter((event) => event.urgency === "Watch Closely").map((event) => event.id),
    exploreFurther: events
      .filter((event) => /opportunity|explore|partnership/i.test(event.opportunity || ""))
      .map((event) => event.id),
    noActionRequired: events.filter((event) => event.urgency === "For Awareness").map((event) => event.id)
  };
}

function buildOneMinuteSummary(events, sentiment, overallRisk) {
  if (!events.length) {
    return "No verified intelligence items are available yet. Run ingestion or connect approved providers.";
  }
  const names = events.slice(0, 3).map((event) => event.headline.replace(/^DEMO:\s*/i, ""));
  return `Today's ${events[0].isDemo ? "demo " : ""}briefing highlights ${names.join("; ")}. Overall business sentiment is ${sentiment.toLowerCase()} and risk is ${overallRisk.toLowerCase()}. Kerwin should focus on items that affect logistics cost, SME demand, marketplace fulfilment, AI compliance and cash-flow timing. Treat all demo items as placeholders until live sources are connected.`;
}

function overallSentiment(events) {
  const cautious = events.filter((event) => event.sentiment === "Cautious").length;
  const constructive = events.filter((event) => event.sentiment === "Constructive").length;
  if (cautious > constructive) return "Cautious";
  if (constructive > cautious) return "Constructive";
  return "Balanced";
}

function averageRisk(scores) {
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  if (average >= 82) return "High";
  if (average >= 58) return "Medium";
  return "Low";
}
