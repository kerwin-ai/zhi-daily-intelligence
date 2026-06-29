import test from "node:test";
import assert from "node:assert/strict";
import { clusterArticles, deduplicateArticles, normalizeTitle, similarity } from "../src/services/dedupe.js";

test("normalizes titles for duplicate detection", () => {
  assert.equal(normalizeTitle("DEMO: SME grants in Malaysia!"), "sme grants malaysia");
});

test("detects similar duplicate articles", () => {
  const left = "SME digital adoption support flagged for business monitoring";
  const right = "SME digital adoption support flagged for monitoring";
  assert.ok(similarity(left, right) > 0.72);
});

test("deduplicates incoming articles against existing records", () => {
  const existing = [{ id: "a1", title: "Ringgit fuel cost sensitivity for couriers", sourceUrl: "https://example.com/a" }];
  const incoming = [
    { id: "a2", title: "Ringgit fuel cost sensitivity for couriers", sourceUrl: "https://example.com/a" },
    { id: "a3", title: "Marketplace fulfilment demand rises", sourceUrl: "https://example.com/b" }
  ];
  const result = deduplicateArticles(existing, incoming);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.rejected.length, 1);
});

test("clusters related articles", () => {
  const clusters = clusterArticles([
    { id: "a1", title: "AI compliance affects SaaS procurement" },
    { id: "a2", title: "AI compliance affects SaaS procurement decisions" },
    { id: "a3", title: "Fuel cost pressure for courier operators" }
  ]);
  assert.equal(clusters.length, 2);
});
