import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

loadDotEnv(path.resolve(rootDir, ".env"));

function bool(value, fallback = false) {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

export const config = {
  rootDir,
  appName: process.env.APP_NAME || "Zhi Daily Intelligence",
  tagline:
    process.env.APP_TAGLINE ||
    "Know what happened. Understand why. Decide what matters.",
  timezone: process.env.APP_TIMEZONE || "Asia/Kuala_Lumpur",
  port: Number(process.env.PORT || 4141),
  dataMode: process.env.DATA_MODE || "demo",
  dataFile: path.resolve(rootDir, process.env.DATA_FILE || "data/app-data.json"),
  sampleDataFile: path.resolve(rootDir, "data/sample-data.json"),
  sessionSecret:
    process.env.SESSION_SECRET ||
    "local-dev-only-change-before-production-2026",
  demoUserEmail: process.env.DEMO_USER_EMAIL || "kerwin@example.com",
  demoUserPassword: process.env.DEMO_USER_PASSWORD || "ZhiDemo!2026",
  enableLocalScheduler: bool(process.env.ENABLE_LOCAL_SCHEDULER, false),
  morningBriefingTime: process.env.MORNING_BRIEFING_TIME || "07:00",
  quietHoursStart: process.env.ALERT_QUIET_HOURS_START || "22:00",
  quietHoursEnd: process.env.ALERT_QUIET_HOURS_END || "07:00",
  providers: {
    llmModel: process.env.LLM_MODEL || "",
    openaiApiKey: process.env.OPENAI_API_KEY || "",
    newsApiProvider: process.env.NEWS_API_PROVIDER || "",
    newsApiKey: process.env.NEWS_API_KEY || "",
    financialDataProvider: process.env.FINANCIAL_DATA_PROVIDER || "",
    financialDataApiKey: process.env.FINANCIAL_DATA_API_KEY || "",
    emailProvider: process.env.EMAIL_PROVIDER || "",
    emailApiKey: process.env.EMAIL_API_KEY || "",
    briefingRecipientEmail: process.env.BRIEFING_RECIPIENT_EMAIL || ""
  }
};

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const index = trimmed.indexOf("=");
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
