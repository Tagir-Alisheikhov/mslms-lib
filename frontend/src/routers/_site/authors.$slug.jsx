import { createFileRoute, Link } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { BookCard } from "@/components/BookCard";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/authors/$slug")({
  component: AuthorPage,
});

function AuthorPage() {
  const { slug } = Route.useParams();
  const { t } = useI18n();

  const { data, loading } = useAsync(async () => {
    const authors = await base44.entities.Author.filter({ slug }, { limit: 1 });
    const author = (Array.isArray(authors) ? authors : authors?.items || [])[0] || null;
    if (!author) return { author: null, works: [] };
    const links = await base44.entities.WorkContributor.filter({ author_id: author.id }, { limit: 100 });
    const workIds = (Array.isArray(links) ? links : links?.items || []).map((link) => link.work_id);
    if (!workIds.length) return { author, works: [] };
    const works = await base44.entities.Work.filter(
      { id: { $in: workIds }, publication_status: "published" },
      { limit: 60 },
    );
    return { author, works: Array.isArray(works) ? works : works?.items || [] };
  }, [slug]);

  if (loading) {
    return <div className="container-x py-20 text-sm text-muted-foreground">{t("common.loading")}</div>;
  }

  const author = data?.author;
  if (!author) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-2xl font-semibold">Автор не найден</h1>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link to="/authors">{t("nav.authors")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-x py-12">
      <div className="grid gap-10 md:grid-cols-[200px_1fr]">
        <div className="mx-auto w-40 md:mx-0 md:w-full">
          <div className="aspect-square overflow-hidden rounded-full border border-border/70 bg-secondary shadow-lg">
            {author.photo_url ? (
              <img src={author.photo_url} alt={author.name} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center font-arabic text-5xl text-primary">
                {author.name?.slice(0, 1)}
              </div>
            )}
          </div>
        </div>
        <div>
          <h1 className="font-arabic text-3xl font-semibold leading-tight sm:text-4xl" dir="rtl">{author.name}</h1>
          {author.original_name && <p className="mt-2 text-lg text-muted-foreground">{author.original_name}</p>}
          <p className="mt-2 text-sm text-muted-foreground">
            {[author.birth_year ? `род. ${author.birth_year}` : null, author.death_year ? `ум. ${author.death_year}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {author.name_variants?.length ? (
            <p className="mt-2 text-xs text-muted-foreground">Также: {author.name_variants.join(", ")}</p>
          ) : null}
          {author.biography && (
            <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {author.biography}
            </p>
          )}
        </div>
      </div>

      <section className="mt-14">
        <h2 className="text-xl font-semibold">Произведения</h2>
        {data.works.length ? (
          <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
            {data.works.map((work) => (
              <BookCard key={work.id} work={work} />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Произведения этого автора пока не опубликованы.</p>
        )}
      </section>
    </div>
  );
}