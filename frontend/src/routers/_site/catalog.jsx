import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { loadSettings } from "@/lib/settings";
import { normalizeText } from "@/lib/arabic";
import { BookCard } from "@/components/BookCard";
import { FilterDialog } from "@/components/catalog/FilterDialog";
import { useWorksAudio } from "@/lib/useWorksAudio";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/catalog")({
  validateSearch: (search) => ({
    category: search.category || undefined,
    lang: search.lang || undefined,
    author: search.author || undefined,
    work: search.work || undefined,
    q: search.q || undefined,
  }),
  component: CatalogPage,
  head: () => ({
    meta: [
      { title: "Каталог — Turāth" },
      { name: "description", content: "Каталог произведений и изданий библиотеки исламского научного наследия." },
    ],
  }),
});

const pick = (value) => (Array.isArray(value) ? value : value?.items || []);

function CatalogPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { category, lang, author, work, q } = search;

  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [workOptions, setWorkOptions] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageSize, setPageSize] = useState(18);

  useEffect(() => {
    loadSettings().then((settings) => {
      const size = Number(settings.search_page_size);
      if (size > 0) setPageSize(size);
    });
  }, []);

  useEffect(() => {
    base44.entities.Category.filter({ is_active: true }, { sort: "sort_order", limit: 60 })
      .then((result) => setCategories(pick(result)))
      .catch(() => setCategories([]));
    base44.entities.Author.list({ sort: "name", limit: 300 })
      .then((result) => setAuthors(pick(result)))
      .catch(() => setAuthors([]));
    base44.entities.Work.filter({ publication_status: "published" }, { sort: "-created_date", limit: 300 })
      .then((result) => setWorkOptions(pick(result)))
      .catch(() => setWorkOptions([]));
  }, []);

  const buildFilter = () => {
    const filter = { publication_status: "published" };
    if (category) filter.category_ids = category;
    if (lang) filter.language = lang;
    if (author) filter.author_ids = author;
    if (work) filter.id = work;
    if (q) {
      const normalized = normalizeText(q);
      filter.$or = [
        ...(normalized ? [{ search_text: { $regex: normalized } }] : []),
        { title: { $regex: q } },
        { original_title: { $regex: q } },
      ];
    }
    return filter;
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setItems([]);
    setCursor(null);
    setHasMore(false);
    base44.entities.Work.filter(buildFilter(), { sort: "-created_date", limit: pageSize })
      .then((page) => {
        if (!alive) return;
        setItems(pick(page));
        setCursor(page?.next_cursor || null);
        setHasMore(Boolean(page?.has_more));
      })
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [category, lang, author, work, q, pageSize]);

  const audioMap = useWorksAudio(items);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await base44.entities.Work.filter(buildFilter(), {
        sort: "-created_date",
        limit: pageSize,
        cursor,
      });
      setItems((prev) => [...prev, ...pick(page)]);
      setCursor(page?.next_cursor || null);
      setHasMore(Boolean(page?.has_more));
    } finally {
      setLoadingMore(false);
    }
  };

  const activeCategory = categories.find((item) => item.id === category);
  const activeFilterCount = [category, lang, author, work].filter(Boolean).length;

  const applyFilters = (next) => navigate({ to: "/catalog", search: { ...next, q } });
  const clearSearch = () => navigate({ to: "/catalog", search: { ...search, q: undefined } });

  return (
    <div className="container-x py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t("nav.catalog")}</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
          {activeCategory ? activeCategory.name : "Все произведения"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Произведения, издания и переводы. Используйте разделы и фильтры, чтобы сузить выборку.
        </p>
      </div>

      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <Button asChild variant={category ? "outline" : "default"} size="sm" className="rounded-full">
            <Link to="/catalog" search={{ category: undefined, lang, author, work, q }}>
              {t("common.all")}
            </Link>
          </Button>
          {categories.map((item) => (
            <Button
              key={item.id}
              asChild
              variant={category === item.id ? "default" : "outline"}
              size="sm"
              className="rounded-full"
            >
              <Link to="/catalog" search={{ category: item.id, lang, author, work, q }}>
                <span className="font-arabic">{item.name}</span>
              </Link>
            </Button>
          ))}
        </div>

        <Button
          variant={activeFilterCount ? "default" : "outline"}
          size="sm"
          className="shrink-0 rounded-full"
          onClick={() => setFiltersOpen(true)}
        >
          <SlidersHorizontal className="me-2 h-4 w-4" />
          Фильтры
          {activeFilterCount ? (
            <span className="ms-1.5 rounded-full bg-primary-foreground/20 px-1.5 text-[11px] tabular-nums">
              {activeFilterCount}
            </span>
          ) : null}
        </Button>
      </div>

      {q ? (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-sm">
            <Search className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{q}</span>
            <button
              type="button"
              aria-label="Сбросить поиск"
              onClick={() => navigate({ to: "/catalog", search: { ...search, q: undefined } })}
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/15 text-primary transition-colors hover:bg-primary/25"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-2xl bg-secondary" />
          ))}
        </div>
      ) : items.length ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {items.map((item) => (
              <BookCard key={item.id} work={item} audio={audioMap[item.id]} />
            ))}
          </div>
          {hasMore && (
            <div className="mt-10 text-center">
              <Button variant="outline" className="rounded-full" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? t("common.loading") : "Показать ещё"}
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-secondary/30 px-6 py-16 text-center text-sm text-muted-foreground">
          {q ? `По запросу «${q}» ничего не найдено.` : "В этом разделе пока нет опубликованных произведений."}
        </div>
      )}

      <FilterDialog
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        value={{ category, lang, author, work }}
        categories={categories}
        authors={authors}
        works={workOptions}
        onApply={applyFilters}
      />
    </div>
  );
}