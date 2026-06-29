export const liveSourceDefinitions = [
  {
    id: "src_fmt_nation",
    name: "Free Malaysia Today - Nation RSS",
    url: "https://www.freemalaysiatoday.com/category/nation/",
    feedUrl: "https://www.freemalaysiatoday.com/category/nation/feed",
    type: "media",
    categoryId: "cat_malaysia",
    defaultCategory: "Top national developments",
    authorityScore: 76,
    country: "Malaysia",
    language: "en",
    keywords: ["Malaysia", "policy", "government", "national"]
  },
  {
    id: "src_fmt_business",
    name: "Free Malaysia Today - Business RSS",
    url: "https://www.freemalaysiatoday.com/category/business/",
    feedUrl: "https://www.freemalaysiatoday.com/category/business/feed",
    type: "media",
    categoryId: "cat_business",
    defaultCategory: "Business and Economy",
    authorityScore: 76,
    country: "Malaysia",
    language: "en",
    keywords: ["business", "economy", "Bursa", "Ringgit", "SMEs"]
  },
  {
    id: "src_fmt_tech",
    name: "Free Malaysia Today - Tech RSS",
    url: "https://www.freemalaysiatoday.com/category/leisure/tech/",
    feedUrl: "https://www.freemalaysiatoday.com/category/leisure/tech/feed",
    type: "media",
    categoryId: "cat_tech",
    defaultCategory: "Technology and AI",
    authorityScore: 76,
    country: "Malaysia",
    language: "en",
    keywords: ["AI", "technology", "cybersecurity", "SaaS"]
  },
  {
    id: "src_bbc_business",
    name: "BBC Business RSS",
    url: "https://www.bbc.com/business",
    feedUrl: "https://feeds.bbci.co.uk/news/business/rss.xml",
    type: "media",
    categoryId: "cat_international",
    defaultCategory: "Global Business and Economy",
    authorityScore: 82,
    country: "International",
    language: "en",
    keywords: ["global economy", "markets", "trade"]
  },
  {
    id: "src_bbc_technology",
    name: "BBC Technology RSS",
    url: "https://www.bbc.com/innovation/technology",
    feedUrl: "https://feeds.bbci.co.uk/news/technology/rss.xml",
    type: "media",
    categoryId: "cat_tech",
    defaultCategory: "Technology and AI",
    authorityScore: 82,
    country: "International",
    language: "en",
    keywords: ["AI", "technology", "cybersecurity"]
  },
  {
    id: "src_cnbc_world",
    name: "CNBC World News RSS",
    url: "https://www.cnbc.com/world/",
    feedUrl: "https://www.cnbc.com/id/100727362/device/rss/rss.html",
    type: "media",
    categoryId: "cat_international",
    defaultCategory: "Financial Markets",
    authorityScore: 80,
    country: "International",
    language: "en",
    keywords: ["markets", "central banks", "rates", "commodities"]
  }
];

const disabledLiveSourceIds = [
  "src_star_news",
  "src_star_business",
  "src_star_smebiz",
  "src_star_tech"
];

export function upsertLiveSources(data, nowIso) {
  data.sources ||= [];
  for (const source of liveSourceDefinitions) {
    const existing = data.sources.find((item) => item.id === source.id);
    if (existing) {
      Object.assign(existing, source, {
        enabled: existing.enabled !== false,
        updatedAt: nowIso
      });
    } else {
      data.sources.push({
        ...source,
        enabled: true,
        notes: "Live RSS source. Confirm publisher terms before commercial redistribution.",
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }
  }
  for (const source of data.sources) {
    if (disabledLiveSourceIds.includes(source.id)) {
      source.enabled = false;
      source.notes = "Disabled because the RSS endpoint returned 404 during live-source verification.";
      source.updatedAt = nowIso;
    }
  }
}
