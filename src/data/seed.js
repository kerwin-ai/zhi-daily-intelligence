import { config } from "../config.js";
import { liveSourceDefinitions } from "./liveSources.js";
import { hashPassword } from "../services/auth.js";
import { getMalaysiaNow } from "../services/time.js";

export function buildSeedData(reference = new Date()) {
  const now = getMalaysiaNow(reference);
  const userId = "usr_kerwin";
  const profileId = "profile_kerwin";

  return {
    meta: {
      appName: config.appName,
      dataMode: config.dataMode,
      demoMode: config.dataMode !== "live",
      generatedAt: now.isoLocal,
      timezone: config.timezone,
      notice:
        "Demo records are placeholders for development. Connect approved providers before treating outputs as live intelligence."
    },
    users: [
      {
        id: userId,
        email: config.demoUserEmail,
        name: "Kerwin Ng",
        role: "owner",
        passwordHash: hashPassword(config.demoUserPassword),
        createdAt: now.isoLocal
      }
    ],
    userProfiles: [
      {
        id: profileId,
        userId,
        country: "Malaysia",
        timezone: config.timezone,
        roleTitle: "Entrepreneur and Managing Director of iExpress",
        companies: [
          "iExpress",
          "iExPoint",
          "FulfillPoint",
          "iExRetail",
          "iExMart",
          "R3 Micro-Fulfillment",
          "Uncle Kurier"
        ],
        industries: [
          "courier",
          "logistics",
          "retail service points",
          "PUDO",
          "eCommerce",
          "fulfilment",
          "micro-fulfilment",
          "retail technology",
          "SaaS",
          "AI",
          "business development",
          "licensing"
        ],
        interests: [
          "government policies",
          "grants",
          "finance",
          "technology",
          "AI",
          "retail",
          "logistics",
          "consumer trends",
          "investments"
        ],
        updatedAt: now.isoLocal
      }
    ],
    sourceCategories: [
      { id: "cat_malaysia", name: "Malaysia", priority: 100 },
      { id: "cat_policy", name: "Policy and Regulation", priority: 95 },
      { id: "cat_business", name: "Business and Economy", priority: 90 },
      { id: "cat_finance", name: "Financial Markets", priority: 88 },
      { id: "cat_tech", name: "Technology and AI", priority: 84 },
      { id: "cat_logistics", name: "Logistics and Supply Chains", priority: 82 },
      { id: "cat_international", name: "International", priority: 78 }
    ],
    sources: [
      source("src_bnm", "Bank Negara Malaysia", "https://www.bnm.gov.my", "official", "cat_finance", 100, "Malaysia"),
      source("src_bursa", "Bursa Malaysia", "https://www.bursamalaysia.com", "official", "cat_finance", 96, "Malaysia"),
      source("src_dosm", "Department of Statistics Malaysia", "https://www.dosm.gov.my", "official", "cat_business", 96, "Malaysia"),
      source("src_mof", "Ministry of Finance Malaysia", "https://www.mof.gov.my", "official", "cat_policy", 95, "Malaysia"),
      source("src_miti", "MITI Malaysia", "https://www.miti.gov.my", "official", "cat_policy", 94, "Malaysia"),
      source("src_mdec", "MDEC", "https://mdec.my", "official", "cat_tech", 90, "Malaysia"),
      source("src_sc", "Securities Commission Malaysia", "https://www.sc.com.my", "official", "cat_finance", 92, "Malaysia"),
      source("src_bernama", "Bernama", "https://www.bernama.com", "media", "cat_malaysia", 84, "Malaysia"),
      source("src_reuters", "Reuters", "https://www.reuters.com", "media", "cat_international", 86, "International"),
      source("src_demo", "Zhi Demo Intelligence Feed", "https://example.com/zhi-demo", "demo", "cat_malaysia", 70, "Demo"),
      ...liveSourceDefinitions.map((item) => ({
        ...item,
        enabled: config.dataMode === "live",
        notes: "Live RSS source. Confirm publisher terms before commercial redistribution.",
        createdAt: now.isoLocal,
        updatedAt: now.isoLocal
      }))
    ],
    rawArticles: [],
    newsEvents: [],
    eventSources: [],
    aiAnalysis: [],
    dailyBriefings: [],
    briefingItems: [],
    watchlists: initialWatchlist(userId, now.isoLocal),
    savedItems: [],
    alerts: [],
    notificationPreferences: [
      {
        id: "pref_kerwin",
        userId,
        emailEnabled: false,
        inAppEnabled: true,
        levels: ["Critical", "High", "Medium"],
        quietHoursStart: config.quietHoursStart,
        quietHoursEnd: config.quietHoursEnd,
        timezone: config.timezone,
        updatedAt: now.isoLocal
      }
    ],
    financialMarketData: [],
    economicCalendar: [],
    processingLogs: [
      {
        id: `log_${Date.now()}`,
        status: "seeded",
        message: "Workspace initialized with source registry, profile and watchlist.",
        createdAt: now.isoLocal
      }
    ],
    sourceReliabilityRecords: []
  };
}

function source(id, name, url, type, categoryId, authorityScore, country) {
  const now = getMalaysiaNow().isoLocal;
  return {
    id,
    name,
    url,
    type,
    categoryId,
    authorityScore,
    country,
    language: "en",
    enabled: true,
    notes: type === "demo" ? "Demo source used only when live providers are unavailable." : "",
    createdAt: now,
    updatedAt: now
  };
}

function initialWatchlist(userId, createdAt) {
  return [
    "iExpress",
    "Courier and logistics Malaysia",
    "SPX Express",
    "J&T Express",
    "Lazada",
    "Shopee",
    "TikTok Shop",
    "Ninja Van",
    "Fulfilment and warehousing",
    "Retail technology",
    "Malaysian SMEs",
    "Government grants",
    "MDEC",
    "AI and SaaS",
    "eCommerce regulations",
    "Fuel prices",
    "Ringgit",
    "Interest rates",
    "Consumer spending"
  ].map((topic, index) => ({
    id: `watch_${String(index + 1).padStart(2, "0")}`,
    userId,
    topic,
    enabled: true,
    priority: index < 6 ? "high" : "standard",
    createdAt
  }));
}
