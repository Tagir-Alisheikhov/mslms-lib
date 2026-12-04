import { Music2 } from "lucide-react";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

export function TrackArt({ src, alt = "", rounded = "rounded-md", className }) {
  return (
    <div className={cn("grid shrink-0 place-items-center overflow-hidden bg-player-border/10", rounded, className)}>
      {src ? (
        <Image src={src} alt={alt} className="h-full w-full object-cover" fittingType="fill" />
      ) : (
        <Music2 className="h-2/5 w-2/5 text-player-muted" aria-hidden="true" />
      )}
    </div>
  );
}