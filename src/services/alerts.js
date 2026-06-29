import { getMalaysiaNow, isWithinQuietHours } from "./time.js";

export function generateAlertsForEvents(data, { userId = "usr_kerwin", reference = new Date() } = {}) {
  const now = getMalaysiaNow(reference);
  const preferences = data.notificationPreferences.find((pref) => pref.userId === userId);
  const quiet = preferences
    ? isWithinQuietHours(now.time.slice(0, 5), preferences.quietHoursStart, preferences.quietHoursEnd)
    : false;
  const existingByEvent = new Set(data.alerts.map((alert) => alert.eventId));
  const newAlerts = [];
  const candidates = [...data.newsEvents]
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, 30);

  for (const event of candidates) {
    if (existingByEvent.has(event.id)) continue;
    const level = alertLevel(event);
    if (!level) continue;
    if (preferences && !preferences.levels.includes(level)) continue;
    const source = data.eventSources.find((item) => item.eventId === event.id);
    newAlerts.push({
      id: `alert_${event.id}`,
      userId,
      eventId: event.id,
      level,
      title: event.headline,
      whatHappened: event.whatHappened || event.summary,
      whyReceived:
        "This matched Kerwin's watchlist, Malaysia/business relevance rules, or risk thresholds.",
      potentialEffect: event.kerwinImpact || event.malaysiaImpact,
      recommendedResponse: event.recommendedAction,
      source: source?.sourceUrl || "",
      confidence: event.confidence,
      quietHoursHeld: quiet,
      read: false,
      createdAt: now.isoLocal
    });
    if (newAlerts.length >= 12) break;
  }

  data.alerts.push(...newAlerts);
  return newAlerts;
}

function alertLevel(event) {
  if (event.urgency === "Act Now" && event.relevanceScore >= 78) return "High";
  if (event.riskLevel === "High" && event.relevanceScore >= 82) return "High";
  if (event.urgency === "Watch Closely" && event.relevanceScore >= 78) return "Medium";
  return null;
}
