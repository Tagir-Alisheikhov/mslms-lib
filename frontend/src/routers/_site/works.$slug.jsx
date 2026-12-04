import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Bookmark, BookmarkCheck, Download, FileText } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { listPublicAssets } from "@/lib/server-fns";
import { GeneratedCover } from "@/components/BookCard";
import { AudioPlayerBlock } from "@/components/audio/AudioPlayerBlock";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { isBookmarked, toggleBookmark, addHistory } from "@/lib/library-store";
import { formatBytes } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/works/$slug")({
  component: WorkPage,
});

function WorkPage() {
  const { slug } = Route.useParams();
  const { t } = useI18n();
  const router = useRouter();
  const navigate = useNavigate();
  const listAssets = useServerFn(listPublicAssets);

  // Returns the visitor to wherever they came from, with a safe fallback.
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.history.back();
      return;
    }
    navigate({ to: "/catalog" });
  };
  const [saved, setSaved] = useState(false);
  const [categories, setCategories] = useState([]);

  const { data: work, loading } = useAsync(async () => {
    const result = await base44.entities.Work.filter({ slug, publication_status: "published" }, { limit: 1 });
    return (Array.isArray(result) ? result : result?.items || [])[0] || null;
  }, [slug]);

  const { data: assetsData } = useAsync(async () => {
    if (!work?.id) return { editions: [], assets: [] };
    return listAssets({ data: { workId: work.id } });
  }, [work?.id]);

  const { data: audioData } = useAsync(async () => {
    if (!work?.id) return { title: "", tracks: [] };
    const result = await base44.entities.AudioCollection.filter({ status: "published" }, { limit: 100 });
    const collections = (Array.isArray(result) ? result : result?.items || []).filter((item) =>
      (item.work_ids || []).includes(work.id),
    );
    if (!collections.length) return { title: "", tracks: [] };

    const order = new Map(collections.map((item, position) => [item.id, position]));
    const tracksResult = await base44.entities.AudioTrack.filter(
      { collection_id: { $in: collections.map((item) => item.id) } },
      { limit: 200 },
    );
    const tracks = (Array.isArray(tracksResult) ? tracksResult : tracksResult?.items || [])
      .map((item) => {
        const collection = collections.find((entry) => entry.id === item.collection_id);
        return {
          ...item,
          collection_title: collections.length > 1 ? collection?.title || "" : "",
          cover_url: item.cover_url || collection?.cover_url || work.cover_url || "",
          work_slug: work.slug,
          work_title: work.title,
          author_name: work.author_names?.[0] || "",
        };
      })
      .sort(
        (a, b) =>
          order.get(a.collection_id) - order.get(b.collection_id) || (a.track_number || 0) - (b.track_number || 0),
      );

    return { title: collections[0].title, tracks };
  }, [work?.id]);

  useEffect(() => {
    if (!work?.category_ids?.length) return;
    base44.entities.Category.filter({ id: { $in: work.category_ids } }, { limit: 20 })
      .then((result) => setCategories(Array.isArray(result) ? result : result?.items || []))
      .catch(() => setCategories([]));
  }, [work?.id]);

  useEffect(() => {
    if (!work) return;
    setSaved(isBookmarked(work.id));
    addHistory({ id: work.id, slug: work.slug, title: work.title, author_name: work.author_names?.[0] || "", cover_url: work.cover_url || "", kind: "work" });
  }, [work?.id]);

  if (loading) {
    return <div className="container-x py-20 text-sm text-muted-foreground">{t("common.loading")}</div>;
  }

  if (!work) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-2xl font-semibold">Произведение не найдено</h1>
        <p className="mt-2 text-sm text-muted-foreground">Возможно, оно снято с публикации.</p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link to="/catalog">{t("nav.catalog")}</Link>
        </Button>
      </div>
    );
  }

  const editions = assetsData?.editions || [];
  const assets = assetsData?.assets || [];
  const assetsByEdition = (editionId) => assets.filter((asset) => asset.edition_id === editionId);
  const readables = assets.filter((asset) => ["pdf", "epub", "docx", "txt"].includes(asset.asset_type));
  const audio = audioData || { title: "", tracks: [] };

  const onToggleBookmark = () => setSaved(toggleBookmark(work));

  return (
    <div>
      <div className="container-x pt-5">
        <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={goBack}>
          <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" />
          {t("common.back")}
        </Button>
      </div>
      <section className="border-b border-border/70 bg-gradient-to-b from-secondary/60 via-secondary/25 to-background">
        <div className="container-x grid gap-10 py-12 md:grid-cols-[240px_1fr] lg:py-16">
          <div className="mx-auto w-40 md:mx-0 md:w-full">
            <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xl ring-1 ring-foreground/5">
              {work.cover_url ? (
                <img src={work.cover_url} alt={work.title} className="h-full w-full object-cover" />
              ) : (
                <GeneratedCover title={work.original_title || work.title} />
              )}
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((category) => (
                <Badge key={category.id} variant="secondary" className="font-arabic font-normal">
                  {category.name}
                </Badge>
              ))}
              <Badge variant="outline">{work.language?.toUpperCase()}</Badge>
            </div>
            <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{work.title}</h1>
            {work.original_title && work.original_title !== work.title && (
              <p className="mt-2 font-arabic text-xl text-muted-foreground" dir="rtl">{work.original_title}</p>
            )}
            {work.author_names?.length ? (
              <p className="mt-4 font-arabic text-base text-foreground/80" dir="rtl">
                {work.author_names.join(" · ")}
              </p>
            ) : null}
            {work.description && (
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{work.description}</p>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              {readables.length ? (
                <Button asChild className="rounded-full">
                  <Link
                    to="/read/$assetId"
                    params={{ assetId: readables[0].id }}
                    search={{ title: work.title, work: work.slug }}
                  >
                    <FileText className="me-2 h-4 w-4" />
                    {t("common.read")}
                  </Link>
                </Button>
              ) : null}
              <Button variant="outline" className="rounded-full" onClick={onToggleBookmark}>
                {saved ? <BookmarkCheck className="me-2 h-4 w-4" /> : <Bookmark className="me-2 h-4 w-4" />}
                {saved ? "На полке" : "На полку"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {audio.tracks.length ? (
        <section className="container-x pt-10">
          <AudioPlayerBlock
            title={audio.title || work.title}
            subtitle={work.author_names?.join(" · ")}
            coverUrl={work.cover_url}
            tracks={audio.tracks}
          />
        </section>
      ) : null}

      <section className="container-x py-12">
        <h2 className="text-xl font-semibold">Издания и файлы</h2>
        {editions.length ? (
          <div className="mt-5 space-y-4">
            {editions.map((edition) => {
              const editionAssets = assetsByEdition(edition.id);
              return (
                <div key={edition.id} className="rounded-2xl border border-border/70 bg-card p-5 transition-shadow hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{edition.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[
                          edition.edition_type,
                          edition.language?.toUpperCase(),
                          edition.publisher,
                          edition.publication_year,
                          edition.volume_number ? `т. ${edition.volume_number}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {edition.translator && (
                        <p className="mt-1 text-xs text-muted-foreground">Перевод: {edition.translator}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {editionAssets.map((asset) => (
                        <Button key={asset.id} asChild size="sm" variant="outline" className="rounded-full">
                          <Link
                            to="/read/$assetId"
                            params={{ assetId: asset.id }}
                            search={{ title: work.title, work: work.slug }}
                          >
                            <FileText className="me-2 h-3.5 w-3.5" />
                            {asset.asset_type.toUpperCase()}
                            {asset.pages_count ? ` · ${asset.pages_count} ${t("common.pages")}` : ""}
                          </Link>
                        </Button>
                      ))}
                      {!editionAssets.length && (
                        <span className="text-xs text-muted-foreground">Файлы ещё не опубликованы</span>
                      )}
                    </div>
                  </div>
                  {editionAssets.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-3 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                      {editionAssets.map((asset) => (
                        <span key={asset.id} className="inline-flex items-center gap-1">
                          <Download className="h-3 w-3" />
                          {asset.original_filename || asset.asset_type} · {formatBytes(asset.file_size)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Издания пока не опубликованы.</p>
        )}
      </section>
    </div>
  );
}