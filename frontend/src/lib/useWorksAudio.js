import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const pick = (value) => (Array.isArray(value) ? value : value?.items || []);

/**
 * Maps work id → its ordered tracks for the visible list, so a card can show
 * a player without one request per card: one query for the collections of the
 * page, one for all of their tracks.
 */
export function useWorksAudio(works = []) {
  const [map, setMap] = useState({});
  const key = works.map((work) => work.id).join(",");

  useEffect(() => {
    if (!works.length) {
      setMap({});
      return undefined;
    }
    let alive = true;

    (async () => {
      const collections = pick(await base44.entities.AudioCollection.filter({ status: "published" }, { limit: 100 }));
      const byWork = {};
      collections.forEach((collection) => {
        (collection.work_ids || []).forEach((workId) => {
          byWork[workId] = [...(byWork[workId] || []), collection.id];
        });
      });

      const needed = [...new Set(works.flatMap((work) => byWork[work.id] || []))];
      if (!needed.length) {
        if (alive) setMap({});
        return;
      }

      const tracks = pick(
        await base44.entities.AudioTrack.filter({ collection_id: { $in: needed } }, { limit: 300 }),
      );

      const next = {};
      works.forEach((work) => {
        const collectionIds = byWork[work.id] || [];
        const items = tracks
          .filter((item) => collectionIds.includes(item.collection_id))
          .sort((a, b) => (a.track_number || 0) - (b.track_number || 0));
        if (items.length) next[work.id] = items;
      });
      if (alive) setMap(next);
    })().catch(() => {
      if (alive) setMap({});
    });

    return () => {
      alive = false;
    };
  }, [key]);

  return map;
}