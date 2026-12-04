import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, BookmarkCheck } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { GeneratedCover } from "@/components/BookCard";
import { isBookmarked, toggleBookmark } from "@/lib/library-store";
import { useI18n } from "@/lib/i18n";

/** Quick look at a work from the home page: study it or put it on the shelf. */
export function WorkPreviewDialog({ work, open, onOpenChange }) {
  const { t } = useI18n();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(work?.id ? isBookmarked(work.id) : false);
  }, [work?.id]);

  if (!work) return null;

  const authors = work.author_names?.length ? work.author_names.join(" · ") : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl overflow-hidden p-0 sm:rounded-2xl">
        <DialogTitle className="sr-only">{work.title}</DialogTitle>
        <div className="grid sm:grid-cols-[180px_1fr]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary sm:aspect-[3/4]">
            {work.cover_url ? (
              <Image src={work.cover_url} alt={work.title} className="h-full w-full object-cover" fittingType="fill" />
            ) : (
              <GeneratedCover title={work.original_title || work.title} />
            )}
          </div>
          <div className="p-5 sm:p-6">
            <h2 className="font-arabic text-xl leading-snug sm:text-2xl" dir="rtl">
              {work.title}
            </h2>
            {work.original_title && work.original_title !== work.title ? (
              <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{work.original_title}</p>
            ) : null}
            {authors ? (
              <p className="mt-2 font-arabic text-sm text-foreground/80" dir="rtl">
                {authors}
              </p>
            ) : null}
            {work.description ? (
              <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-muted-foreground">{work.description}</p>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild className="rounded-full" onClick={() => onOpenChange(false)}>
                <Link to="/works/$slug" params={{ slug: work.slug }}>
                  Изучать
                  <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => setSaved(toggleBookmark(work))}
              >
                {saved ? <BookmarkCheck className="me-2 h-4 w-4" /> : <Bookmark className="me-2 h-4 w-4" />}
                {saved ? t("work.onShelf") : t("work.addToShelf")}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}