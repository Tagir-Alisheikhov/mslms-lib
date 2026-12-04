import { createFileRoute, Link } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { CmsPage } from "@/components/cms/CmsPage";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/p/$slug")({
  component: CmsRoute,
});

function CmsRoute() {
  const { slug } = Route.useParams();
  const { t } = useI18n();

  const { data: page, loading } = useAsync(async () => {
    const result = await base44.entities.Page.filter({ slug, status: "published" }, { limit: 1 });
    return (Array.isArray(result) ? result : result?.items || [])[0] || null;
  }, [slug]);

  if (loading) {
    return <div className="container-x py-20 text-sm text-muted-foreground">{t("common.loading")}</div>;
  }

  if (!page) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-2xl font-semibold">Страница не найдена</h1>
        <p className="mt-2 text-sm text-muted-foreground">Возможно, страница ещё не опубликована.</p>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link to="/">На главную</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <header className="border-b border-border/70 bg-secondary/30">
        <div className="container-x py-12">
          <h1 className="text-3xl font-semibold sm:text-4xl">{page.title}</h1>
          {page.seo_description && <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{page.seo_description}</p>}
        </div>
      </header>
      <CmsPage page={page} />
    </div>
  );
}