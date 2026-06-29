import test from "node:test";
import assert from "node:assert/strict";
import { calculateRelevanceScore, inferUrgency } from "../src/services/scoring.js";

const profile = {
  companies: ["iExpress"],
  industries: ["courier", "logistics", "eCommerce", "fulfilment"],
  interests: ["Ringgit", "Government grants"]
};

const watchlist = [{ topic: "Courier and logistics Malaysia", enabled: true }];

test("scores Malaysia logistics items highly", () => {
  const event = {
    headline: "Courier and logistics Malaysia fuel cost watch",
    summary: "Fuel and ringgit costs may affect courier operators.",
    tags: ["Courier and logistics Malaysia", "Fuel prices", "Ringgit"],
    region: "Malaysia",
    urgency: "Watch Closely",
    confidence: "Medium",
    publishedAt: new Date().toISOString()
  };
  const score = calculateRelevanceScore({
    event,
    source: { authorityScore: 90 },
    profile,
    watchlist,
    now: new Date()
  });
  assert.ok(score >= 70);
});

test("infers watch urgency for relevant policy and cost items", () => {
  const urgency = inferUrgency(
    {
      title: "Government grant update for SME logistics platforms",
      summary: "Relevant to SMEs and logistics providers.",
      tags: ["Government grants", "logistics"]
    },
    profile,
    watchlist
  );
  assert.equal(urgency, "Watch Closely");
});
