import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { Button } from "@/components/ui/button";
import { SearchField } from "@/components/SearchField";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { LatestWorkCard } from "@/components/home/LatestWorkCard";
import { WorkPreviewDialog } from "@/components/home/WorkPreviewDialog";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_site/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "Turāth — библиотека исламского наследия" },
      {
        name: "description",
        content:
          "Произведения, издания, рукописи и аудиолекции исламского научного наследия. Поиск по арабскому тексту, закладки и продолжение чтения.",
      },
    ],
  }),
});

const pick = (value) => (Array.isArray(value) ? value : value?.items || []);

function HomePage() {
  const { t } = useI18n();
  const [preview, setPreview] = useState(null);

  const { data } = useAsync(async () => {
    const [worksPage, categoriesPage] = await Promise.all([
      base44.entities.Work.filter({ publication_status: "published" }, { sort: "-created_date", limit: 8 }),
      base44.entities.Category.filter({ is_active: true }, { sort: "sort_order", limit: 8 }),
    ]);

    const categories = await Promise.all(
      pick(categoriesPage).map(async (category) => ({
        ...category,
        count: await base44.entities.Work.count({
          publication_status: "published",
          category_ids: category.id,
        }),
      })),
    );

    return { works: pick(worksPage), categories };
  }, []);

  const works = data?.works || [];
  const categories = data?.categories || [];

  return (
    <div className="pb-16">
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_120%_at_10%_-10%,hsl(var(--accent)/0.28),transparent_58%)]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(80%_90%_at_90%_0%,hsl(var(--primary)/0.14),transparent_60%)]" />
        <div className="container-x flex flex-col items-center py-16 text-center md:py-24">
          <div className="fade-up w-full">
            <h1 className="mx-auto max-w-3xl text-3xl font-semibold leading-[1.14] sm:text-5xl lg:text-6xl">
              {t("home.hero.title")}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t("home.hero.subtitle")}
            </p>
            <SearchField variant="hero" className="mx-auto mt-8 max-w-2xl" />
          </div>
        </div>
      </section>

      {categories.length ? (
        <section className="container-x mt-14">
          <SectionHead title={t("home.categories")} to="/catalog" />
          <CategoryGrid categories={categories} />
        </section>
      ) : null}

      <section className="container-x mt-14">
        <SectionHead title={t("home.newArrivals")} to="/catalog" />
        {works.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {works.map((work) => (
              <LatestWorkCard key={work.id} work={work} onOpen={() => setPreview(work)} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-secondary/30 px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              Каталог пока пуст. Добавьте произведения в административной панели — они появятся здесь автоматически.
            </p>
            <Button asChild variant="outline" className="mt-4 rounded-full">
              <Link to="/admin/works">Открыть управление каталогом</Link>
            </Button>
          </div>
        )}
      </section>

      <WorkPreviewDialog work={preview} open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)} />
    </div>
  );
}

function SectionHead({ title, to }) {
  const { t } = useI18n();
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      <Link to={to} className="group inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        {t("home.viewAll")}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
      </Link>
    </div>
  );
}