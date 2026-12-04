import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

export const SETTING_DEFAULTS = {
  site_name: "Turāth",
  default_language: "ru",
  search_rrf_k: "60",
  search_page_size: "18",
  upload_max_mb: "200",
  allowed_formats: "pdf,epub,docx,txt,jpg,jpeg,png,webp,mp3,m4a,mp4",
  public_downloads: "true",
  player_style: "spotify",
};

let cache = null;
let pendingPromise = null;

export async function loadSettings(force = false) {
  if (cache && !force) return cache;
  if (!pendingPromise || force) {
    pendingPromise = base44.entities.SiteSetting
      .list({ limit: 100 })
      .then((result) => {
        const items = Array.isArray(result) ? result : result?.items || [];
        const next = { ...SETTING_DEFAULTS };
        items.forEach((item) => {
          if (item.key) next[item.key] = item.value;
        });
        cache = next;
        return next;
      })
      .catch(() => {
        cache = { ...SETTING_DEFAULTS };
        return cache;
      });
  }
  return pendingPromise;
}

export function useSetting(key) {
  const [value, setValue] = useState(SETTING_DEFAULTS[key]);
  useEffect(() => {
    let alive = true;
    loadSettings().then((settings) => {
      if (alive) setValue(settings[key]);
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return value;
}