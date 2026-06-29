export async function analyseWithConfiguredLlm(event, profile) {
  if (!process.env.OPENAI_API_KEY) {
    return analyseWithoutExternalLlm(event, profile);
  }

  return analyseWithoutExternalLlm(event, profile);
}

export function analyseWithoutExternalLlm(event, profile) {
  const hasBusinessFit = intersects(event.tags, profile.industries.concat(profile.interests));
  const affectsLogistics = event.tags.some((tag) =>
    /logistics|courier|fulfil|pudo|shipping|marketplace|fuel|ringgit/i.test(tag)
  );
  const malaysiaImpact =
    event.region === "Malaysia"
      ? "Direct Malaysia relevance. Verify against official or high-authority local sources before acting."
      : "Indirect Malaysia relevance through trade, capital flows, technology adoption or supply chains.";

  return {
    eventId: event.id,
    model: process.env.LLM_MODEL || "local-rule-based-demo",
    facts:
      "Facts are limited to stored source metadata and demo/provider summaries. No unsupported claims are added.",
    whatHappened: event.summary,
    whyItHappened:
      event.angle ||
      "The event appears linked to policy, market, technology or operating-cost pressures.",
    whyNow:
      event.isDemo
        ? "Demo item generated for the current Malaysia briefing cycle."
        : "The item was selected because it is recent, material or relevant to the configured watchlist.",
    immediateImpact: affectsLogistics
      ? "Potential near-term effect on delivery volumes, operating cost, service-point demand or fulfilment planning."
      : "Near-term impact is mainly informational unless additional verified facts increase urgency.",
    secondOrderEffect: hasBusinessFit
      ? "Could influence partner priorities, SME buying behaviour, pricing discipline or investment appetite."
      : "Second-order impact is limited unless the issue becomes broader or touches Malaysia directly.",
    malaysiaImpact,
    kerwinImpact: affectsLogistics
      ? "Relevant to iExpress, iExPoint, FulfillPoint or retail partner discussions."
      : "Limited direct effect on Kerwin's businesses at this stage.",
    opportunity: hasBusinessFit
      ? "Explore partnerships, product positioning or customer education if verified details support action."
      : "No direct opportunity identified from verified facts.",
    risk: affectsLogistics
      ? "Margin, operational workload or customer expectation risk if the trend accelerates."
      : "Low direct business risk based on available information.",
    recommendedAction:
      event.urgency === "Act Now"
        ? "Review today and assign an owner for follow-up."
        : event.urgency === "Watch Closely"
          ? "Monitor this week and wait for primary-source confirmation."
          : "No direct action required.",
    guardrailNotes: [
      "Separate facts from interpretation.",
      "Use source links and publication timestamps.",
      "Treat financial commentary as general business information, not investment advice."
    ]
  };
}

function intersects(left, right) {
  const haystack = right.map((item) => item.toLowerCase());
  return left.some((tag) => haystack.some((item) => item.includes(tag.toLowerCase()) || tag.toLowerCase().includes(item)));
}
