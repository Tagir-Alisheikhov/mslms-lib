import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { Image } from "@/components/ui/image";
import { WorkAudioStrip } from "@/components/audio/WorkAudioStrip";
import { cn } from "@/lib/utils";

function hashHue(seed = "") {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return h;
}

export function GeneratedCover({ title, className, compact = false }) {
  const hue = hashHue(title);
  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-hidden",
        compact ? "p-3" : "p-4",
        className,
      )}
      style={{
        background: `linear-gradient(155deg, hsl(${hue} 24% 26%), hsl(${(hue + 34) % 360} 20% 15%))`,
      }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
        <defs>
          <pattern id={`p-${hue}`} width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M9 0v18M0 9h18" stroke="hsl(36 40% 70%)" strokeWidth="0.4" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill={`url(#p-${hue})`} />
        <circle cx="50" cy="50" r="26" fill="none" stroke="hsl(36 45% 72%)" strokeWidth="0.7" opacity="0.7" />
        <circle cx="50" cy="50" r="19" fill="none" stroke="hsl(36 45% 72%)" strokeWidth="0.4" opacity="0.6" />
      </svg>
      <span className="relative z-10 text-[8px] uppercase tracking-[0.2em] text-[hsl(36_40%_80%)]/80">Turāth</span>
      <p
        className={cn(
          "relative z-10 line-clamp-3 font-arabic leading-snug text-[hsl(40_38%_94%)]",
          compact ? "text-sm" : "line-clamp-4 text-lg",
        )}
        dir="rtl"
      >
        {title}
      </p>
    </div>
  );
}

export function BookCard({ work, audio, className }) {
  const authors = work.author_names?.length ? work.author_names.join("، ") : work.author_name;

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5",
        className,
      )}
    >
      {audio?.length ? <WorkAudioStrip tracks={audio} coverUrl={work.cover_url} /> : null}

      <Link to="/works/$slug" params={{ slug: work.slug }} className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary">
          {work.cover_url ? (
            <Image
              src={work.cover_url}
              alt={work.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              fittingType="fill"
            />
          ) : (
            <GeneratedCover compact title={work.original_title || work.title} />
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-2 font-arabic text-[15px] leading-snug text-foreground" dir="rtl">
            {work.title}
          </h3>
          {authors ? (
            <p className="mt-1.5 line-clamp-1 font-arabic text-xs text-muted-foreground" dir="rtl">
              {authors}
            </p>
          ) : null}
          <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[11px] font-medium text-primary">
            عرض المزيد
            <ChevronDown className="h-3 w-3" />
          </span>
        </div>
      </Link>
    </article>
  );
}