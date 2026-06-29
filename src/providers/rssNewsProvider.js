import { execFile } from "node:child_process";
import http from "node:http";
import https from "node:https";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function fetchRssFeed(source) {
  if (!source.feedUrl) {
    return [];
  }

  const xml = await fetchText(source.feedUrl, source.name);
  return parseRssItems(xml, source);
}

async function fetchText(url, sourceName) {
  try {
    return await fetchWithNode(url);
  } catch (primaryError) {
    try {
      return await fetchWithPowerShell(url);
    } catch (fallbackError) {
      throw new Error(
        `RSS fetch failed for ${sourceName}: ${primaryError.message}; PowerShell fallback: ${fallbackError.message}`
      );
    }
  }
}

function fetchWithNode(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const client = target.protocol === "http:" ? http : https;
    const request = client.get(
      target,
      {
        timeout: 20000,
        headers: {
          "User-Agent": "ZhiDailyIntelligence/0.1 (+respectful RSS ingestion)",
          Accept: "application/rss+xml, application/xml, text/xml, */*"
        }
      },
      (response) => {
        const location = response.headers.location;
        if ([301, 302, 303, 307, 308].includes(response.statusCode) && location) {
          response.resume();
          if (redirects >= 3) {
            reject(new Error("too many redirects"));
          } else {
            resolve(fetchWithNode(new URL(location, target).toString(), redirects + 1));
          }
          return;
        }

        if (response.statusCode < 200 || response.statusCode >= 300) {
          response.resume();
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }

        const chunks = [];
        response.setEncoding("utf8");
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => resolve(chunks.join("")));
      }
    );
    request.on("timeout", () => request.destroy(new Error("request timed out")));
    request.on("error", reject);
  });
}

async function fetchWithPowerShell(url) {
  if (process.platform !== "win32") {
    throw new Error("not available on this platform");
  }
  const safeUrl = String(url).replace(/'/g, "''");
  const { stdout } = await execFileAsync(
    "powershell.exe",
    [
      "-NoProfile",
      "-Command",
      `[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $OutputEncoding=[System.Text.Encoding]::UTF8; $ProgressPreference='SilentlyContinue'; (Invoke-WebRequest -Uri '${safeUrl}' -UseBasicParsing -TimeoutSec 25 -Headers @{'User-Agent'='ZhiDailyIntelligence/0.1'}).Content`
    ],
    {
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true
    }
  );
  return stdout;
}

export function parseRssItems(xml, source) {
  const itemMatches = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)];
  const entryMatches = [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)];
  const matches = itemMatches.length ? itemMatches : entryMatches;
  const items = matches.map((match) => parseItem(match[0], source));
  return items.filter((item) => item.title && item.sourceUrl);
}

function parseItem(itemXml, source) {
  const title = text(itemXml, "title");
  const link = linkHref(itemXml) || text(itemXml, "link") || text(itemXml, "guid");
  const published = text(itemXml, "pubDate") || text(itemXml, "published");
  const summary = stripTags(text(itemXml, "description") || text(itemXml, "summary"));
  return {
    id: `rss_${hash(`${source.id}:${link || title}`)}`,
    title,
    category: source.defaultCategory || "Uncategorised",
    region: source.country === "Malaysia" ? "Malaysia" : "International",
    location: source.country || "Unknown",
    sourceId: source.id,
    sourceName: source.name,
    sourceUrl: link,
    publishedAt: published ? new Date(published).toISOString() : new Date().toISOString(),
    eventAt: "",
    summary,
    tags: source.keywords || [],
    claims: [],
    provider: "rss",
    sourceType: source.type || "media",
    originalReportingType: "rss_item",
    confidence: source.type === "official" ? "High" : "Medium",
    isDemo: false
  };
}

function text(xml, tagName) {
  const match = xml.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  return match ? decodeEntities(match[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim()) : "";
}

function linkHref(xml) {
  const match = xml.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i);
  return match ? decodeEntities(match[1]) : "";
}

function stripTags(value) {
  return decodeEntities(String(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function decodeEntities(value) {
  return String(value)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([a-f0-9]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

function hash(value) {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result << 5) - result + value.charCodeAt(index);
    result |= 0;
  }
  return Math.abs(result).toString(36);
}
