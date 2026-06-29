process.env.DATA_MODE = "live";
process.env.DATA_FILE = "./data/live-app-data.json";

const { config } = await import("../src/config.js");
const { buildSeedData } = await import("../src/data/seed.js");
const { generateDailyBriefing } = await import("../src/services/briefing.js");
const { runIngestion } = await import("../src/services/ingestion.js");
const { JsonStore } = await import("../src/storage/jsonStore.js");

const store = new JsonStore(config.dataFile, () => buildSeedData());
await store.load();
await store.update(async (data) => {
  Object.assign(data, buildSeedData());
  await runIngestion(data, { provider: "live" });
  await generateDailyBriefing(data, { level: "standard" });
});

console.log(`Seeded live data store ${config.dataFile}`);
