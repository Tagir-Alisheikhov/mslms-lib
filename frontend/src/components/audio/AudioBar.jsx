import { Gauge, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, X } from "lucide-react";
import { useAudio } from "@/components/audio/AudioProvider";
import { ProgressLine } from "@/components/audio/ProgressLine";
import { TrackArt } from "@/components/audio/TrackArt";
import { TrackModal } from "@/components/audio/TrackModal";
import { usePlayerSkin } from "@/components/audio/playerSkins";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

const RATES = [0.75, 1, 1.25, 1.5, 2];

/**
 * Thin translucent bar under the header. It follows the visitor across the
 * site, opens the full "now playing" dialog on click and never covers content.
 */
export function AudioBar() {
  const {
    track,
    playing,
    time,
    duration,
    rate,
    queue,
    loading,
    shuffle,
    repeat,
    toggle,
    next,
    prev,
    seek,
    stop,
    setRate,
    toggleShuffle,
    cycleRepeat,
    openModal,
  } = useAudio();
  const skin = usePlayerSkin();

  if (!track) return null;

  const nextRate = () => {
    const position = RATES.indexOf(rate);
    setRate(RATES[(position + 1) % RATES.length]);
  };

  const subtitle =
    track.collection_title || track.author_name || (queue.length > 1 ? `${queue.length} записей` : "Аудиозапись");

  return (
    <>
      <div
        data-player={skin.key}
        className="sticky top-16 z-30 border-b border-border/60 bg-background/60 backdrop-blur-xl supports-[backdrop-filter]:bg-background/50"
      >
        <div className="container-x relative flex h-14 items-center gap-2 sm:gap-3">
          <ProgressLine
            value={time}
            max={duration}
            onSeek={seek}
            className="absolute inset-x-0 top-0 h-0.5 rounded-none bg-secondary"
          />

          <button
            type="button"
            onClick={openModal}
            className="flex min-w-0 flex-1 items-center gap-3 text-start"
            aria-label="Открыть плеер"
          >
            <TrackArt src={track.cover_url} alt={track.title} rounded={skin.art} className="h-9 w-9" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-arabic text-sm font-medium leading-tight" dir="rtl">
                {track.title}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                {subtitle} · {formatDuration(time)}
              </span>
            </span>
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Перемешать"
              aria-pressed={shuffle}
              className={cn(
                "hidden h-8 w-8 place-items-center rounded-full transition-colors sm:grid",
                shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={prev}
              aria-label="Предыдущая запись"
              disabled={queue.length < 2}
              className="hidden h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30 sm:grid"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Пауза" : "Слушать"}
              className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
            >
              {loading ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 translate-x-px" />
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Следующая запись"
              disabled={queue.length < 2}
              className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label="Повтор"
              aria-pressed={repeat !== "off"}
              className={cn(
                "hidden h-8 w-8 place-items-center rounded-full transition-colors sm:grid",
                repeat !== "off" ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={nextRate}
              aria-label="Скорость воспроизведения"
              className="hidden h-8 items-center gap-1 rounded-full px-2 text-[11px] tabular-nums text-muted-foreground transition-colors hover:text-foreground lg:flex"
            >
              <Gauge className="h-3.5 w-3.5" /> {rate}×
            </button>
          </div>

          <button
            type="button"
            onClick={stop}
            aria-label="Закрыть плеер"
            className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <TrackModal />
    </>
  );
}