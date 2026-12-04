/**
 * Arabic-aware text normalization and Reciprocal Rank Fusion.
 * Shared by the search server function and the admin write path so the
 * normalized representation stored with a record matches the query side.
 */

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;
const ARABIC_RANGE = /[\u0600-\u06FF]/;

export function normalizeArabic(input = "") {
  return String(input)
    .normalize("NFKC")
    .replace(TASHKEEL, "")
    .replace(TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeLatin(input = "") {
  return String(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeText(input = "") {
  const text = String(input);
  const arabic = ARABIC_RANGE.test(text) ? normalizeArabic(text) : "";
  const latin = normalizeLatin(text);
  return [arabic, latin].filter(Boolean).join(" ").trim();
}

export function tokenize(query = "") {
  return normalizeText(query)
    .split(" ")
    .filter((token) => token.length > 1)
    .slice(0, 6);
}

export function isArabic(input = "") {
  return ARABIC_RANGE.test(String(input));
}

/**
 * Reciprocal Rank Fusion over several ranked result lists.
 * Each list is an array of items carrying a stable `id`.
 * score = Σ 1 / (k + rank)
 */
export function rrfFuse(lists, { k = 60 } = {}) {
  const scores = new Map();
  const meta = new Map();

  lists.forEach((list) => {
    (list || []).forEach((item, index) => {
      if (!item?.id) return;
      const rank = index + 1;
      const current = scores.get(item.id) || 0;
      scores.set(item.id, current + 1 / (k + rank));
      if (!meta.has(item.id)) meta.set(item.id, { item, sources: [] });
      const entry = meta.get(item.id);
      entry.sources.push({ list: item.source, rank });
      entry.item = { ...entry.item, ...item };
    });
  });

  return Array.from(scores.entries())
    .map(([id, score]) => ({ ...meta.get(id).item, id, score: Number(score.toFixed(6)) }))
    .sort((a, b) => b.score - a.score);
}