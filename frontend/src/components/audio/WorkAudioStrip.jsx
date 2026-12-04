import { Pause, Play } from "lucide-react";
import { useAudio } from "@/components/audio/AudioProvider";
import { usePlayerSkin } from "@/components/audio/playerSkins";
import { TrackArt } from "@/components/audio/TrackArt";
import { ProgressLine } from "@/components/audio/ProgressLine";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The same player design as the work page block, shrunk to a card header.
 * It shares the global playback queue, so a card and the work page never
 * play two different things at once.
 */
export function WorkAudioStrip({ tracks = [], coverUrl }) {
  const { play, toggle, track, playing, time, duration, seek } = useAudio();
  const skin = usePlayerSkin();

  if (!tracks.length) return null;

  const owns = (item) => tracks.some((entry) => entry.id === item?.id);
  const current = owns(track) ? track : tracks[0];
  const isActive = owns(track);
  const isPlaying = isActive && playing;
  const total = tracks.reduce((sum, item) => sum + (Number(item.duration_seconds) || 0), 0);

  return (
    <div data-player={skin.key} className="bg-player px-3 py-2.5 text-player-foreground">
      <div className="flex items-center gap-2.5">
        <TrackArt
          src={current.cover_url || coverUrl}
          alt={current.title}
          rounded={skin.art}
          className="h-9 w-9"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-arabic text-[12px] leading-tight" dir="rtl">
            {current.title}
          </p>
          <p className="mt-0.5 truncate text-[10px] text-player-muted">
            {tracks.length} записей · {formatDuration(total)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => (isActive ? toggle() : play(current, tracks))}
          aria-label={isPlaying ? "Пауза" : "Слушать"}
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-full transition-transform hover:scale-105",
            skin.playButton,
          )}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-px" />}
        </button>
      </div>
      {isActive ? (
        <ProgressLine value={time} max={duration} onSeek={seek} className={cn("mt-2", skin.progress)} />
      ) : null}
    </div>
  );
}