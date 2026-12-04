/**
 * Local reader state: bookmarks, reading/listening progress and history.
 * Kept in localStorage behind this module so a server-side account sync can be
 * added later without touching the reader or the audio player.
 */

const KEYS = {
  bookmarks: "library.bookmarks",
  progress: "library.progress",
  history: "library.history",
};

function read(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("library-store-change"));
  } catch {
    /* storage unavailable */
  }
}

export function getBookmarks() {
  const all = read(KEYS.bookmarks, {});
  return Object.values(all).sort((a, b) => (b.saved_at || "").localeCompare(a.saved_at || ""));
}

export function isBookmarked(workId) {
  return Boolean(read(KEYS.bookmarks, {})[workId]);
}

export function toggleBookmark(work) {
  const all = read(KEYS.bookmarks, {});
  if (all[work.id]) {
    delete all[work.id];
  } else {
    all[work.id] = {
      id: work.id,
      slug: work.slug,
      title: work.title,
      author_name: work.author_names?.[0] || work.author_name || "",
      cover_url: work.cover_url || "",
      saved_at: new Date().toISOString(),
    };
  }
  write(KEYS.bookmarks, all);
  return Boolean(all[work.id]);
}

export function getProgress(key) {
  return read(KEYS.progress, {})[key] || null;
}

export function saveProgress(key, payload) {
  const all = read(KEYS.progress, {});
  all[key] = { ...payload, updated_at: new Date().toISOString() };
  write(KEYS.progress, all);
}

export function getAllProgress() {
  const all = read(KEYS.progress, {});
  return Object.entries(all)
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""));
}

export function addHistory(entry) {
  const all = read(KEYS.history, []);
  const next = [
    { ...entry, at: new Date().toISOString() },
    ...all.filter((item) => !(item.slug === entry.slug && item.kind === entry.kind)),
  ].slice(0, 40);
  write(KEYS.history, next);
}

export function getHistory() {
  return read(KEYS.history, []);
}

export function clearHistory() {
  write(KEYS.history, []);
}