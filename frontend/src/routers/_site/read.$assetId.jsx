import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Maximize2, Bookmark } from "lucide-react";
import { getAssetUrl } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAsync } from "@/lib/useAsync";
import { addHistory, getProgress, saveProgress } from "@/lib/library-store";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/read/$assetId")({
  validateSearch: (search) => ({ title: search.title || "", work: search.work || "" }),
  component: ReaderPage,
});

function ReaderPage() {
  const { assetId } = Route.useParams();
  const { title, work } = Route.useSearch();
  const { t } = useI18n();
  const getUrl = useServerFn(getAssetUrl);
  const containerRef = useRef(null);
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState(false);

  const { data, loading, error } = useAsync(() => getUrl({ data: { assetId } }), [assetId]);

  useEffect(() => {
    const stored = getProgress(assetId);
    if (stored?.page) setPage(stored.page);
    if (title) {
      addHistory({ id: assetId, slug: work || assetId, title, kind: "read" });
    }
  }, [assetId]);

  const goTo = (next) => {
    const total = data?.pages_count || 0;
    const value = Math.max(1, total ? Math.min(next, total) : next);
    setPage(value);
    saveProgress(assetId, {
      kind: "read",
      asset_id: assetId,
      title: title || data?.filename || "Документ",
      work_slug: work,
      page: value,
      total: total || 0,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1400);
  };

  const fullscreen = () => {
    if (containerRef.current?.requestFullscreen) containerRef.current.requestFullscreen();
  };

  if (loading) {
    return <div className="container-x py-20 text-sm text-muted-foreground">{t("common.loading")}</div>;
  }

  if (error) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-2xl font-semibold">Файл недоступен</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link to="/catalog">{t("nav.catalog")}</Link>
        </Button>
      </div>
    );
  }

  const total = data?.pages_count || 0;
  const src = `${data.url}#page=${page}&zoom=page-width&toolbar=0&navpanes=0`;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-secondary/40">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-background px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{title || data.filename || "Документ"}</p>
          <p className="text-[11px] text-muted-foreground">
            {data.asset_type?.toUpperCase()} {total ? `· ${total} ${t("common.pages")}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => goTo(page - 1)} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </Button>
          <Input
            value={page}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (!Number.isNaN(value) && value > 0) setPage(value);
            }}
            onBlur={() => goTo(page)}
            className="h-8 w-16 text-center text-sm"
            aria-label="Page number"
          />
          {total ? <span className="text-xs text-muted-foreground">/ {total}</span> : null}
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => goTo(page + 1)} aria-label="Next page">
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
          <Button variant="outline" size="sm" className="h-8 rounded-full" onClick={() => goTo(page)}>
            <Bookmark className="me-1.5 h-3.5 w-3.5" />
            {saved ? "Сохранено" : "Отметить"}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={fullscreen} aria-label="Fullscreen">
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div ref={containerRef} className="flex-1 bg-[hsl(200_10%_88%)] dark:bg-[hsl(200_14%_14%)]">
        <iframe
          key={page}
          src={src}
          title={title || "Reader"}
          className="h-full w-full border-0"
          allow="fullscreen"
        />
      </div>
    </div>
  );
}