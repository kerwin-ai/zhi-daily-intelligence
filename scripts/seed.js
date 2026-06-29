import { config } from "../src/config.js";
import { buildSeedData } from "../src/data/seed.js";
import { generateDailyBriefing } from "../src/services/briefing.js";
import { runIngestion } from "../src/services/ingestion.js";
import { JsonStore } from "../src/storage/jsonStore.js";

const store = new JsonStore(config.dataFile, () => buildSeedData());
await store.load();
await store.update(async (data) => {
  Object.assign(data, buildSeedData());
  await runIngestion(data, { provider: config.dataMode === "live" ? "live" : "demo" });
  await generateDailyBriefing(data, { level: "standard" });
});

console.log(`Seeded ${config.dataFile}`);
