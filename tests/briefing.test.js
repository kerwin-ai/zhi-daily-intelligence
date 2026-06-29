import test from "node:test";
import assert from "node:assert/strict";
import { buildSeedData } from "../src/data/seed.js";
import { generateDailyBriefing } from "../src/services/briefing.js";
import { runIngestion } from "../src/services/ingestion.js";

test("generates a daily briefing from ingested events", async () => {
  const data = buildSeedData();
  await runIngestion(data);
  const briefing = await generateDailyBriefing(data, { level: "standard" });
  assert.equal(briefing.level, "standard");
  assert.ok(briefing.sections.oneMinuteSummary.includes("briefing"));
  assert.ok(data.briefingItems.length > 0);
});
