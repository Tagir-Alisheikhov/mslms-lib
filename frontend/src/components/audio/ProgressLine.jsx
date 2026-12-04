import { cn } from "@/lib/utils";

export function ProgressLine({ value = 0, max = 0, onSeek, className, label }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  const seekTo = (event) => {
    if (!onSeek || !max) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    onSeek(ratio * max);
  };

  return (
    <div
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label={label || "Позиция воспроизведения"}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      onClick={seekTo}
      onKeyDown={(event) => {
        if (!onSeek || !max) return;
        if (event.key === "ArrowRight") onSeek(Math.min(max, value + 5));
        if (event.key === "ArrowLeft") onSeek(Math.max(0, value - 5));
      }}
      className={cn("h-1.5 w-full cursor-pointer rounded-full bg-player-border/20", className)}
    >
      <div className="h-full rounded-full bg-player-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}