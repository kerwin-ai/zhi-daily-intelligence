import { config } from "../config.js";
import { generateDailyBriefing, getLatestBriefing } from "./briefing.js";
import { runIngestion } from "./ingestion.js";
import { getMalaysiaNow } from "./time.js";

export function startLocalScheduler(store) {
  if (!config.enableLocalScheduler) return null;

  return setInterval(async () => {
    const now = getMalaysiaNow();
    if (now.time.slice(0, 5) !== config.morningBriefingTime) return;
    await store.update(async (data) => {
      const existing = getLatestBriefing(data, { date: now.date, level: "standard" });
      if (existing) return existing;
      await runIngestion(data);
      return generateDailyBriefing(data, { level: "standard" });
    });
  }, 60 * 1000);
}
