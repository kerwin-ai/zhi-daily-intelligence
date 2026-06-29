import { getMalaysiaNow } from "../services/time.js";

export function getDemoArticles(reference = new Date()) {
  const now = getMalaysiaNow(reference);
  const today = now.date;
  const dateSuffix = today.replace(/-/g, "");
  const yesterday = shiftDate(today, -1);

  return [
    article({
      id: `demo_art_sme_digital_${dateSuffix}`,
      title: "DEMO: SME digital adoption support flagged for business monitoring",
      category: "Policy and Regulation",
      region: "Malaysia",
      location: "Malaysia",
      sourceId: "src_demo",
      sourceName: "Zhi Demo Intelligence Feed",
      sourceUrl: `https://example.com/zhi-demo/${today}/sme-digital-adoption`,
      publishedAt: `${today}T06:15:00+08:00`,
      eventAt: `${today}T05:50:00+08:00`,
      summary:
        "Placeholder policy item showing how SME digitalisation, grants and platform adoption would be analysed for Kerwin.",
      tags: ["SMEs", "Government grants", "MDEC", "Retail technology", "AI and SaaS"],
      claims: [
        "The item is a demo placeholder, not a live government announcement.",
        "Production should verify any grant detail against official ministry or agency records."
      ],
      angle:
        "Potential tailwind for SMEs adopting retail technology, fulfilment tools and AI-assisted operations."
    }),
    article({
      id: `demo_art_ringgit_cost_${dateSuffix}`,
      title: "DEMO: Ringgit and fuel cost sensitivity remains relevant for courier operators",
      category: "Business and Economy",
      region: "Malaysia",
      location: "Kuala Lumpur",
      sourceId: "src_demo",
      sourceName: "Zhi Demo Intelligence Feed",
      sourceUrl: `https://example.com/zhi-demo/${today}/ringgit-fuel-costs`,
      publishedAt: `${today}T06:40:00+08:00`,
      eventAt: `${today}T06:00:00+08:00`,
      summary:
        "Placeholder operating-cost item showing how fuel, FX and consumer spending signals affect logistics margins.",
      tags: ["Fuel prices", "Ringgit", "Courier and logistics Malaysia", "Consumer spending"],
      claims: [
        "The item is demo data and does not contain live FX, fuel or inflation figures.",
        "Live deployment should connect licensed market and official statistical sources."
      ],
      angle:
        "Rising input-cost sensitivity can affect delivery pricing, route efficiency and retail service-point profitability."
    }),
    article({
      id: `demo_art_marketplaces_${dateSuffix}`,
      title: "DEMO: Marketplace fulfilment demand points to PUDO and micro-fulfilment opportunity",
      category: "Logistics, Retail and eCommerce",
      region: "Malaysia",
      location: "Malaysia",
      sourceId: "src_demo",
      sourceName: "Zhi Demo Intelligence Feed",
      sourceUrl: `https://example.com/zhi-demo/${today}/marketplace-fulfilment`,
      publishedAt: `${today}T07:05:00+08:00`,
      eventAt: `${today}T06:30:00+08:00`,
      summary:
        "Placeholder commercial item showing how eCommerce logistics and PUDO demand would be ranked.",
      tags: ["Shopee", "Lazada", "TikTok Shop", "PUDO", "Fulfilment and warehousing"],
      claims: [
        "This is a demo scenario, not a verified marketplace announcement.",
        "Production analysis should use official marketplace, carrier or filings data where available."
      ],
      angle:
        "If marketplace parcel density shifts toward decentralised pickup, iExPoint and retail partners may gain leverage."
    }),
    article({
      id: `demo_art_global_ai_${dateSuffix}`,
      title: "DEMO: Global AI compliance momentum may affect SaaS procurement decisions",
      category: "Technology and AI",
      region: "International",
      location: "Global",
      sourceId: "src_demo",
      sourceName: "Zhi Demo Intelligence Feed",
      sourceUrl: `https://example.com/zhi-demo/${today}/global-ai-compliance`,
      publishedAt: `${today}T04:20:00+08:00`,
      eventAt: `${yesterday}T22:00:00+08:00`,
      summary:
        "Placeholder global technology item showing how overseas AI governance can affect Malaysian SaaS buyers.",
      tags: ["AI", "SaaS", "cybersecurity", "Technology and AI"],
      claims: [
        "This is a demo item and should not be treated as a live regulation update.",
        "Live deployment should verify with official regulators or primary legal texts."
      ],
      angle:
        "Procurement teams may ask for more AI auditability, data controls and vendor documentation."
    }),
    article({
      id: `demo_art_shipping_${dateSuffix}`,
      title: "DEMO: Regional supply-chain delay risk deserves monitoring, not immediate action",
      category: "International Trade and Supply Chains",
      region: "International",
      location: "ASEAN",
      sourceId: "src_demo",
      sourceName: "Zhi Demo Intelligence Feed",
      sourceUrl: `https://example.com/zhi-demo/${today}/supply-chain-monitor`,
      publishedAt: `${yesterday}T21:30:00+08:00`,
      eventAt: `${yesterday}T19:00:00+08:00`,
      summary:
        "Placeholder logistics item showing how older but still relevant supply-chain developments are labelled.",
      tags: ["International trade", "supply chains", "shipping", "logistics"],
      claims: [
        "This is a demo item published yesterday and retained only because it may remain operationally relevant.",
        "Live deployment should cross-check with port, carrier or trade sources."
      ],
      angle:
        "A mild regional delay signal could matter for cross-border inventory planning, but does not require action yet."
    })
  ];
}

function article(input) {
  return {
    ...input,
    provider: "demo",
    sourceType: "demo",
    originalReportingType: "demo_placeholder",
    confidence: "Developing",
    isDemo: true,
    retrievedAt: getMalaysiaNow().isoLocal
  };
}

function shiftDate(yyyyMmDd, days) {
  const date = new Date(`${yyyyMmDd}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
