const URGENCY_POINTS = {
  "Act Now": 100,
  "Watch Closely": 70,
  "For Awareness": 35
};

const RISK_POINTS = {
  Critical: 100,
  High: 82,
  Medium: 58,
  Low: 30
};

export function calculateRelevanceScore({ event, source, profile, watchlist, now = new Date() }) {
  const sourceAuthority = clamp(source?.authorityScore ?? 50, 0, 100);
  const recency = recencyScore(event.publishedAt, now);
  const malaysia = event.region === "Malaysia" ? 100 : keywordHit(event, ["Malaysia", "ASEAN"]) ? 65 : 35;
  const business = businessRelevanceScore(event, profile, watchlist);
  const financial = keywordHit(event, ["ringgit", "fuel", "interest", "consumer", "cost", "market"]) ? 85 : 45;
  const urgency = URGENCY_POINTS[event.urgency] ?? 45;
  const reliability = event.confidence === "High" ? 100 : event.confidence === "Medium" ? 72 : 45;
  const novelty = event.isDeveloping ? 80 : 60;

  const score =
    sourceAuthority * 0.18 +
    recency * 0.15 +
    malaysia * 0.15 +
    business * 0.22 +
    financial * 0.1 +
    urgency * 0.1 +
    reliability * 0.07 +
    novelty * 0.03;

  return Math.round(clamp(score, 0, 100));
}

export function inferUrgency(article, profile, watchlist) {
  const text = `${article.title} ${article.summary} ${(article.tags || []).join(" ")}`.toLowerCase();
  if (/critical|ban|shutdown|default|breach|strike|fraud|emergency/.test(text)) return "Act Now";
  const score = businessRelevanceScore(article, profile, watchlist);
  if (score >= 72 || /fuel|ringgit|interest|grant|regulation|logistics|marketplace/.test(text)) {
    return "Watch Closely";
  }
  return "For Awareness";
}

export function inferRiskLevel(event) {
  const text = `${event.title || event.headline || ""} ${event.summary || ""} ${(event.tags || []).join(" ")}`.toLowerCase();
  if (/critical|shutdown|breach|fraud|default|emergency/.test(text)) return "High";
  if (/fuel|cost|interest|regulation|supply-chain|delay|ringgit/.test(text)) return "Medium";
  return "Low";
}

export function businessRelevanceScore(event, profile, watchlist = []) {
  const text = `${event.title || event.headline || ""} ${event.summary || ""} ${(event.tags || []).join(" ")}`.toLowerCase();
  const profileTerms = [
    ...(profile?.companies || []),
    ...(profile?.industries || []),
    ...(profile?.interests || [])
  ];
  const watchTerms = watchlist.filter((item) => item.enabled !== false).map((item) => item.topic || item);
  const terms = profileTerms.concat(watchTerms).filter(Boolean);
  let hits = 0;
  for (const term of terms) {
    const clean = String(term).toLowerCase();
    if (clean && (text.includes(clean) || clean.split(/\s+/).some((part) => part.length > 4 && text.includes(part)))) {
      hits += 1;
    }
  }
  return clamp(35 + hits * 8, 0, 100);
}

export function riskScore(level) {
  return RISK_POINTS[level] ?? 30;
}

function recencyScore(publishedAt, now) {
  const published = new Date(publishedAt || 0).getTime();
  if (!published) return 20;
  const hours = Math.max(0, (now.getTime() - published) / 36e5);
  return clamp(100 - hours * 4, 15, 100);
}

function keywordHit(event, keywords) {
  const text = `${event.title || event.headline || ""} ${event.summary || ""} ${(event.tags || []).join(" ")}`.toLowerCase();
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
