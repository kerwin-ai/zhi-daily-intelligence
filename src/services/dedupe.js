const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "at",
  "by",
  "from",
  "demo"
]);

export function normalizeTitle(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .join(" ")
    .trim();
}

export function tokenSet(text) {
  return new Set(normalizeTitle(text).split(/\s+/).filter(Boolean));
}

export function similarity(left, right) {
  const a = tokenSet(left);
  const b = tokenSet(right);
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter((token) => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return intersection / union;
}

export function isDuplicate(left, right) {
  if (left.sourceUrl && right.sourceUrl && left.sourceUrl === right.sourceUrl) return true;
  return similarity(left.title, right.title) >= 0.72 && samePublicationDay(left, right);
}

function samePublicationDay(left, right) {
  const leftDate = String(left.publishedAt || "").slice(0, 10);
  const rightDate = String(right.publishedAt || "").slice(0, 10);
  if (!leftDate || !rightDate) return true;
  return leftDate === rightDate;
}

export function deduplicateArticles(existing, incoming) {
  const accepted = [];
  const rejected = [];
  for (const article of incoming) {
    const duplicate = existing.concat(accepted).find((candidate) => isDuplicate(candidate, article));
    if (duplicate) {
      rejected.push({
        article,
        duplicateOf: duplicate.id,
        reason: "duplicate_title_or_url"
      });
    } else {
      accepted.push(article);
    }
  }
  return { accepted, rejected };
}

export function clusterArticles(articles) {
  const clusters = [];
  for (const article of articles) {
    const match = clusters.find((cluster) =>
      cluster.articles.some((candidate) => isDuplicate(candidate, article))
    );
    if (match) {
      match.articles.push(article);
    } else {
      clusters.push({
        id: `cluster_${clusters.length + 1}`,
        title: article.title,
        articles: [article]
      });
    }
  }
  return clusters;
}
