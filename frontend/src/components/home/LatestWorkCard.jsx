import { Image } from "@/components/ui/image";
import { GeneratedCover } from "@/components/BookCard";

/** Cover-first card for the newest works; a click opens the preview dialog. */
export function LatestWorkCard({ work, onOpen }) {
  const authors = work.author_names?.length ? work.author_names.join("، ") : "";

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card text-start transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
    >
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
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <h3 className="line-clamp-2 font-arabic text-sm leading-snug text-foreground sm:text-[15px]" dir="rtl">
          {work.title}
        </h3>
        {authors ? (
          <p className="mt-1.5 line-clamp-1 font-arabic text-xs text-muted-foreground" dir="rtl">
            {authors}
          </p>
        ) : null}
      </div>
    </button>
  );
}