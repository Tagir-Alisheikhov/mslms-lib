import { Pause, Play } from "lucide-react";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TrackRow({ item, index, active, playing, onPlay }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-secondary/60",
        active && "bg-primary/5",
      )}
    >
      <span
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs tabular-nums",
          active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
        )}
      >
        {active ? (
          playing ? (
            <Pause className="h-3.5 w-3.5" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )
        ) : (
          item.track_number || index + 1
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-arabic text-sm" dir="rtl">
          {item.title}
        </span>
        {item.collection_title ? (
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{item.collection_title}</span>
        ) : null}
      </span>
      <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
        {item.duration_seconds ? formatDuration(item.duration_seconds) : ""}
      </span>
    </button>
  );
}