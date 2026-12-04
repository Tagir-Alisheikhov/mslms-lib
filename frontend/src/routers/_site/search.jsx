import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Search as SearchIcon } from "lucide-react";
import { searchLibrary } from "@/lib/server-fns";
import { BookCard } from "@/components/BookCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/search")({
  validateSearch: (search) => ({ q: search.q || "" }),
  component: SearchPage,
  head: () => ({ meta: [{ title: "Поиск — Turāth" }] }),
});

function SearchPage() {
  const { t } = useI18n();
  const { q } = Route.useSearch();
  const runSearch = useServerFn(searchLibrary);
  const [query, setQuery] = useState(q || "");
  const [state, setState] = useState({ loading: false, data: null, error: null });

  useEffect(() => {
    setQuery(q || "");
    if (!q || q.trim().length < 2) {
      setState({ loading: false, data: null, error: null });
      return;
    }
    let alive = true;
    setState({ loading: true, data: null, error: null });
    runSearch({ data: { q } })
      .then((data) => alive && setState({ loading: false, data, error: null }))
      .catch((error) => alive && setState({ loading: false, data: null, error }));
    return () => {
      alive = false;
    };
  }, [q]);

  const data = state.data;
  const total = data
    ? (data.works?.length || 0) + (data.authors?.length || 0) + (data.categories?.length || 0) + (data.editions?.length || 0)
    : 0;

  return (
    <div className="container-x py-10">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t("common.search")}</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">
        {q ? `«${q}»` : "Поиск по библиотеке"}
      </h1>

      <form
        className="mt-6 flex max-w-2xl gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (query.trim().length > 1) {
            window.history.replaceState(null, "", `/search?q=${encodeURIComponent(query.trim())}`);
            setState({ loading: true, data: null, error: null });
            runSearch({ data: { q: query.trim() } })
              .then((result) => setState({ loading: false, data: result, error: null }))
              .catch((error) => setState({ loading: false, data: null, error }));
          }
        }}
      >
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("search.placeholder")}
            className="h-11 rounded-full ps-9"
          />
        </div>
        <Button type="submit" className="h-11 rounded-full px-6">{t("common.search")}</Button>
      </form>

      {data?.tokens?.length ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Нормализованный запрос: {data.tokens.join(" · ")} — диакритика и варианты алифа/йа приведены к одной форме.
        </p>
      ) : null}

      {state.loading && <p className="mt-10 text-sm text-muted-foreground">{t("common.loading")}</p>}

      {state.error && (
        <p className="mt-10 rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive">
          Поиск недоступен: {state.error.message}
        </p>
      )}

      {!state.loading && q && data && total === 0 && (
        <div className="mt-10 rounded-xl border border-dashed border-border bg-secondary/30 px-6 py-14 text-center text-sm text-muted-foreground">
          Ничего не найдено. Попробуйте другое написание или более общий запрос.
        </div>
      )}

      {data?.works?.length ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Произведения <span className="text-sm font-normal text-muted-foreground">({data.works.length})</span></h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {data.works.map((work) => (
              <BookCard key={work.id} work={work} />
            ))}
          </div>
        </section>
      ) : null}

      {data?.authors?.length ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Авторы</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.authors.map((author) => (
              <Link
                key={author.id}
                to="/authors/$slug"
                params={{ slug: author.slug }}
                className="rounded-xl border border-border/70 bg-card px-5 py-4 hover:border-primary/30"
              >
                <p className="font-arabic text-base" dir="rtl">{author.name}</p>
                {author.original_name && <p className="mt-1 text-xs text-muted-foreground">{author.original_name}</p>}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {data?.editions?.length ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Издания</h2>
          <div className="mt-4 space-y-2">
            {data.editions.map((edition) => (
              <div key={edition.id} className="rounded-xl border border-border/70 bg-card px-5 py-3">
                <p className="text-sm">{edition.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[edition.edition_type, edition.language?.toUpperCase(), edition.publisher].filter(Boolean).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {data?.categories?.length ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Категории</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.categories.map((category) => (
              <Button key={category.id} asChild variant="outline" size="sm" className="rounded-full">
                <Link to="/catalog" search={{ category: category.id }}>
                  <span className="font-arabic">{category.name}</span>
                </Link>
              </Button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}