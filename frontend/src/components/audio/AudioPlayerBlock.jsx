import { useEffect, useRef } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useAudio } from "@/components/audio/AudioProvider";
import { ProgressLine } from "@/components/audio/ProgressLine";
import { TrackArt } from "@/components/audio/TrackArt";
import { TrackRow } from "@/components/audio/TrackRow";
import { usePlayerSkin } from "@/components/audio/playerSkins";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_VISIBLE_TRACKS = 10;

/**
 * Player block for an entity page: the player sits at the top of the block,
 * the related track list follows it and plays as one queue. Long lists scroll
 * and remember where the listener stopped scrolling.
 */
export function AudioPlayerBlock({ title, subtitle, coverUrl, tracks, emptyText = "Записей пока нет" }) {
  const { play, toggle, track, playing, time, duration, queue, next, prev, seek, openModal } = useAudio();
  const listRef = useRef(null);
  const scrollKey = `player.scroll:${tracks?.[0]?.collection_id || title || ""}`;
  const scrollable = (tracks?.length || 0) > MAX_VISIBLE_TRACKS;

  useEffect(() => {
    const element = listRef.current;
    if (!element) return;
    const saved = Number(window.sessionStorage.getItem(scrollKey)) || 0;
    if (saved) element.scrollTop = saved;
  }, [scrollKey]);

  if (!tracks?.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-secondary/30 px-6 py-10 text-center text-sm text-muted-foreground">
        {emptyText}
      </div>
    );
  }

  const active = tracks.find((item) => item.id === track?.id) || null;
  const total = tracks.reduce((sum, item) => sum + (Number(item.duration_seconds) || 0), 0);

  const select = (item) => {
    if (item.id === track?.id) {
      toggle();
    } else {
      play(item, tracks);
    }
    openModal();
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
      <div className="relative bg-secondary/40 p-5 sm:p-7">
        <div className="flex items-center gap-4 sm:items-end sm:gap-6 sm:pe-20">
          <TrackArt
            src={coverUrl || tracks[0].cover_url}
            alt={title}
            rounded="rounded-xl"
            className="h-20 w-20 shrink-0 shadow-lg sm:h-28 sm:w-28"
          />
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 font-arabic text-xl font-semibold leading-tight sm:text-2xl" dir="rtl">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 truncate font-arabic text-xs text-muted-foreground sm:text-sm" dir="rtl">
                {subtitle}
              </p>
            ) : null}
            <p className="mt-2 text-[11px] text-muted-foreground">
              {tracks.length} записей · {formatDuration(total)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (active ? toggle() : play(tracks[0], tracks))}
          aria-label={active && playing ? "Пауза" : "Слушать всё"}
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.02] sm:absolute sm:end-7 sm:top-7 sm:mt-0 sm:h-14 sm:w-14 sm:shrink-0 sm:hover:scale-105"
        >
          {active && playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-px" />}
          <span className="sm:hidden">{active && playing ? "Пауза" : "Слушать всё"}</span>
        </button>

        {active ? (
          <div className="mt-5 flex items-center gap-3">
            <span className="w-9 shrink-0 text-[10px] tabular-nums text-muted-foreground">{formatDuration(time)}</span>
            <ProgressLine value={time} max={duration} onSeek={seek} className="h-1" />
            <span className="w-9 shrink-0 text-[10px] tabular-nums text-muted-foreground">{formatDuration(duration)}</span>
            <div className="hidden items-center gap-0.5 sm:flex">
              <button
                type="button"
                onClick={prev}
                aria-label="Предыдущая запись"
                disabled={queue.length < 2}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Следующая запись"
                disabled={queue.length < 2}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <ol
        ref={listRef}
        onScroll={(event) => {
          window.sessionStorage.setItem(scrollKey, String(event.currentTarget.scrollTop));
        }}
        className={scrollable ? "max-h-[24rem] divide-y divide-border/60 overflow-y-auto" : "divide-y divide-border/60"}
      >
        {tracks.map((item, position) => (
          <li key={item.id}>
            <TrackRow item={item} index={position} active={item.id === track?.id} playing={playing} onPlay={() => select(item)} />
          </li>
        ))}
      </ol>
    </section>
  );
}