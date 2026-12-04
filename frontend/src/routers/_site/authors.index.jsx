import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/authors/")({
  component: AuthorsPage,
  head: () => ({ meta: [{ title: "Авторы — Turāth" }] }),
});

const pick = (value) => (Array.isArray(value) ? value : value?.items || []);

function AuthorsPage() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [counts, setCounts] = useState({});
  const [viaWorks, setViaWorks] = useState([]);

  const { data, loading } = useAsync(() => base44.entities.Author.list({ sort: "name", limit: 200 }), []);
  const authors = pick(data);

  // One aggregate call covers the "works per author" counter for every card.
  useEffect(() => {
    base44.entities.WorkContributor.aggregate({ query: {}, groupBy: "author_id" })
      .then((result) => {
        const map = {};
        (result?.rows || []).forEach((row) => {
          if (row.author_id) map[row.author_id] = row.count;
        });
        setCounts(map);
      })
      .catch(() => setCounts({}));
  }, []);

  // A work title in the search box also brings up everyone who wrote that work.
  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setViaWorks([]);
      return;
    }
    let alive = true;
    base44.entities.Work.filter(
      { publication_status: "published", title: { $regex: term } },
      { limit: 60 },
    )
      .then(async (works) => {
        const ids = pick(works).map((work) => work.id);
        if (!ids.length) return [];
        const links = await base44.entities.WorkContributor.filter({ work_id: { $in: ids } }, { limit: 200 });
        return pick(links).map((link) => link.author_id);
      })
      .then((ids) => alive && setViaWorks(ids.filter(Boolean)))
      .catch(() => alive && setViaWorks([]));
    return () => {
      alive = false;
    };
  }, [query]);

  const term = query.trim().toLowerCase();
  const filtered = term
    ? authors.filter(
        (author) =>
          viaWorks.includes(author.id) ||
          [author.name, author.original_name, ...(author.name_variants || [])]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(term)),
      )
    : authors;

  return (
    <div className="container-x py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t("nav.authors")}</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Учёные и авторы</h1>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Имя автора или название труда"
            className="rounded-full ps-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-xl bg-secondary" />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {filtered.map((author) => (
            <Link
              key={author.id}
              to="/authors/$slug"
              params={{ slug: author.slug }}
              className="group flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 transition-all hover:border-primary/30 hover:shadow-md sm:flex-row sm:items-start sm:p-5"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary">
                {author.photo_url ? (
                  <img src={author.photo_url} alt={author.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="font-arabic text-lg text-primary">{author.name?.slice(0, 1)}</span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-arabic text-sm sm:text-base" dir="rtl">
                  {author.name}
                </span>
                {author.death_year ? (
                  <span className="mt-1 block text-[11px] text-muted-foreground">ум. {author.death_year} هـ</span>
                ) : null}
                <span className="mt-2 inline-flex items-center rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-secondary-foreground">
                  {counts[author.id] || 0}
                </span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border bg-secondary/30 px-6 py-14 text-center text-sm text-muted-foreground">
          {term ? "Ничего не найдено — попробуйте другое имя или название труда." : "Авторы пока не добавлены."}
        </p>
      )}
    </div>
  );
}