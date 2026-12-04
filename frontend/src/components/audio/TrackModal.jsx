import { Link } from "@tanstack/react-router";
import { BookOpen, Gauge, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAudio } from "@/components/audio/AudioProvider";
import { ProgressLine } from "@/components/audio/ProgressLine";
import { TrackArt } from "@/components/audio/TrackArt";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

const RATES = [0.75, 1, 1.25, 1.5, 2];

/** Full "now playing" dialog shared by every player surface. */
export function TrackModal() {
  const {
    track,
    playing,
    time,
    duration,
    rate,
    queue,
    shuffle,
    repeat,
    loading,
    modalOpen,
    closeModal,
    toggle,
    next,
    prev,
    seek,
    setRate,
    toggleShuffle,
    cycleRepeat,
  } = useAudio();

  if (!track) return null;

  const subtitle = track.collection_title || track.author_name || "";
  const single = queue.length < 2;

  return (
    <Dialog open={modalOpen} onOpenChange={(open) => !open && closeModal()}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogTitle className="sr-only">{track.title}</DialogTitle>

        <div className="flex flex-col items-center text-center">
          <TrackArt
            src={track.cover_url}
            alt={track.title}
            rounded="rounded-2xl"
            className="h-40 w-40 shadow-lg"
          />
          <h2 className="mt-5 line-clamp-2 font-arabic text-xl leading-snug" dir="rtl">
            {track.title}
          </h2>
          {subtitle ? (
            <p className="mt-1 line-clamp-1 font-arabic text-sm text-muted-foreground" dir="rtl">
              {subtitle}
            </p>
          ) : null}
        </div>

        <div className="mt-5">
          <ProgressLine value={time} max={duration} onSeek={seek} className="h-1.5" />
          <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-muted-foreground">
            <span>{formatDuration(time)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Перемешать"
            aria-pressed={shuffle}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition-colors",
              shuffle ? "text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Shuffle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={prev}
            disabled={single}
            aria-label="Предыдущая запись"
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
          >
            <SkipBack className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Пауза" : "Слушать"}
            className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
          >
            {loading ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : playing ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5 translate-x-px" />
            )}
          </button>
          <button
            type="button"
            onClick={next}
            disabled={single}
            aria-label="Следующая запись"
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
          >
            <SkipForward className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label="Повтор"
            aria-pressed={repeat !== "off"}
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition-colors",
              repeat !== "off" ? "text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          <Gauge className="me-1 h-3.5 w-3.5 text-muted-foreground" />
          {RATES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRate(value)}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] tabular-nums transition-colors",
                rate === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground",
              )}
            >
              {value}×
            </button>
          ))}
        </div>

        {track.work_slug ? (
          <Button asChild variant="outline" className="mt-5 w-full rounded-full" onClick={closeModal}>
            <Link to="/works/$slug" params={{ slug: track.work_slug }}>
              <BookOpen className="me-2 h-4 w-4" />
              Перейти к работе
            </Link>
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}