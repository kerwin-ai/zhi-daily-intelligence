export function searchArchive(data, query = "") {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const events = data.newsEvents.filter((event) => searchable(event).includes(q));
  const briefings = data.dailyBriefings.filter((briefing) =>
    searchableBriefing(briefing).includes(q)
  );
  return [
    ...events.map((event) => ({ type: "event", id: event.id, title: event.headline, date: event.publishedAt })),
    ...briefings.map((briefing) => ({ type: "briefing", id: briefing.id, title: briefing.title, date: briefing.date }))
  ].slice(0, 50);
}

export function filterEvents(data, params = {}) {
  const query = (params.query || "").toLowerCase();
  const category = params.category || "";
  const region = params.region || "";
  const urgency = params.urgency || "";
  const source = params.source || "";
  const date = params.date || "";

  return data.newsEvents
    .filter((event) => !query || searchable(event).includes(query))
    .filter((event) => !category || event.category === category)
    .filter((event) => !region || event.region === region)
    .filter((event) => !urgency || event.urgency === urgency)
    .filter((event) => !date || event.publishedAt?.startsWith(date))
    .filter((event) => !source || event.sourceIds?.includes(source))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
}

function searchable(event) {
  return [
    event.headline,
    event.category,
    event.region,
    event.location,
    event.summary,
    event.whatHappened,
    event.whyItHappened,
    event.kerwinImpact,
    event.opportunity,
    event.risk,
    ...(event.tags || [])
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function searchableBriefing(briefing) {
  return JSON.stringify(briefing).toLowerCase();
}
