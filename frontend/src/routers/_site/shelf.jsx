import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Bookmark, History, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookCard } from "@/components/BookCard";
import { getBookmarks, getHistory, getAllProgress, clearHistory } from "@/lib/library-store";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/shelf")({
  component: ShelfPage,
  head: () => ({ meta: [{ title: "Моя полка — Turāth" }] }),
});

function Count({ value }) {
  return (
    <span className="ms-2 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-foreground/10 px-1.5 text-[10px] font-semibold tabular-nums">
      {value}
    </span>
  );
}

function ShelfPage() {
  const { t } = useI18n();
  const [bookmarks, setBookmarks] = useState([]);
  const [history, setHistory] = useState([]);
  const [progress, setProgress] = useState([]);

  const refresh = () => {
    setBookmarks(getBookmarks());
    setHistory(getHistory());
    setProgress(getAllProgress());
  };

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    window.addEventListener("library-store-change", onChange);
    return () => window.removeEventListener("library-store-change", onChange);
  }, []);

  const reading = progress.filter((entry) => entry.kind !== "audio");
  const listening = progress.filter((entry) => entry.kind === "audio");

  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">Моя полка</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Закладки, история и прогресс хранятся в этом браузере — регистрация не нужна.
      </p>

      <Tabs defaultValue="bookmarks" className="mt-8">
        <TabsList className="no-scrollbar flex w-full justify-start gap-1 overflow-x-auto rounded-full p-1 sm:w-auto sm:justify-center">
          <TabsTrigger value="bookmarks" className="shrink-0 rounded-full">
            <Bookmark className="me-2 h-3.5 w-3.5" /> Закладки <Count value={bookmarks.length} />
          </TabsTrigger>
          <TabsTrigger value="progress" className="shrink-0 rounded-full">
            Продолжить <Count value={reading.length + listening.length} />
          </TabsTrigger>
          <TabsTrigger value="history" className="shrink-0 rounded-full">
            <History className="me-2 h-3.5 w-3.5" /> История <Count value={history.length} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bookmarks" className="mt-8">
          {bookmarks.length ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
              {bookmarks.map((bookmark) => (
                <BookCard
                  key={bookmark.id}
                  work={{
                    id: bookmark.id,
                    slug: bookmark.slug,
                    title: bookmark.title,
                    author_names: bookmark.author_name ? [bookmark.author_name] : [],
                    cover_url: bookmark.cover_url,
                  }}
                />
              ))}
            </div>
          ) : (
            <Empty text="Закладок пока нет. Откройте книгу и нажмите «На полку»." />
          )}
        </TabsContent>

        <TabsContent value="progress" className="mt-8">
          {reading.length || listening.length ? (
            <div className="space-y-3">
              {[...reading, ...listening].map((entry) => (
                <div
                  key={entry.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-arabic text-sm font-medium" dir="rtl">
                      {entry.title}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {entry.kind === "audio" ? "Аудиозапись" : "Чтение"}
                    </p>
                  </div>
                  {entry.kind === "audio" ? (
                    entry.work_slug ? (
                      <Button asChild size="sm" variant="outline" className="rounded-full">
                        <Link to="/works/$slug" params={{ slug: entry.work_slug }}>
                          {t("common.listen")}
                        </Link>
                      </Button>
                    ) : null
                  ) : (
                    <Button asChild size="sm" variant="outline" className="rounded-full">
                      <Link
                        to="/read/$assetId"
                        params={{ assetId: entry.asset_id }}
                        search={{ title: entry.title, work: entry.work_slug || "" }}
                      >
                        {t("common.read")}
                      </Link>
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty text="Прогресс появится, когда вы начнёте читать или слушать." />
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-8">
          {history.length ? (
            <div className="space-y-2">
              {history.map((entry, index) => (
                <div
                  key={`${entry.slug}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-5 py-3"
                >
                  <Link to="/works/$slug" params={{ slug: entry.slug }} className="min-w-0">
                    <p className="truncate font-arabic text-sm" dir="rtl">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 truncate font-arabic text-xs text-muted-foreground" dir="rtl">
                      {entry.author_name}
                    </p>
                  </Link>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 rounded-full text-muted-foreground"
                onClick={() => {
                  clearHistory();
                  refresh();
                }}
              >
                <Trash2 className="me-2 h-3.5 w-3.5" /> Очистить историю
              </Button>
            </div>
          ) : (
            <Empty text="История пуста." />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Empty({ text }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-secondary/30 px-6 py-16 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}