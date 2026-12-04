import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { BookCard } from "@/components/BookCard";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const BLOCK_TYPES = [
  { type: "hero", label: "Hero" },
  { type: "text", label: "Text" },
  { type: "quote", label: "Quote" },
  { type: "featured_works", label: "Featured works" },
  { type: "latest_works", label: "Latest works" },
  { type: "category_grid", label: "Category grid" },
  { type: "featured_authors", label: "Featured authors" },
  { type: "banner", label: "Banner" },
  { type: "cta", label: "Call to action" },
];

export function BlockRenderer({ block }) {
  const config = block.configuration || {};
  const type = block.block_type;

  if (type === "hero") return <HeroBlock config={config} />;
  if (type === "text") return <TextBlock config={config} />;
  if (type === "quote") return <QuoteBlock config={config} />;
  if (type === "featured_works") return <WorksBlock config={config} featured />;
  if (type === "latest_works") return <WorksBlock config={config} />;
  if (type === "category_grid") return <CategoriesBlock config={config} />;
  if (type === "featured_authors") return <AuthorsBlock config={config} />;
  if (type === "banner") return <BannerBlock config={config} />;
  if (type === "cta") return <CtaBlock config={config} />;
  return null;
}

function Heading({ children, config, to }) {
  const { t } = useI18n();
  if (!children) return null;
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-semibold sm:text-3xl">{children}</h2>
      {to && (
        <Link to={to} className="group inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          {t("home.viewAll")}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}

function HeroBlock({ config }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-secondary/40 px-8 py-14 sm:px-14">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(100%_120%_at_0%_0%,hsl(var(--accent)/0.3),transparent_60%)]" />
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
          {config.title || "Turāth"}
        </h1>
        {config.subtitle && (
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">{config.subtitle}</p>
        )}
        {config.cta_label && (
          <Button asChild className="mt-7 rounded-full" size="lg">
            <Link to={config.cta_url || "/catalog"}>{config.cta_label}</Link>
          </Button>
        )}
      </div>
    </section>
  );
}

function TextBlock({ config }) {
  return (
    <div className="max-w-3xl">
      {config.title && <h2 className="mb-4 text-2xl font-semibold">{config.title}</h2>}
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">{config.text}</p>
    </div>
  );
}

function QuoteBlock({ config }) {
  return (
    <figure className="mx-auto max-w-3xl rounded-2xl border border-border/70 bg-card px-8 py-12 text-center">
      <blockquote className="font-arabic text-xl leading-loose text-foreground" dir="rtl">
        «{config.text || config.quote}»
      </blockquote>
      {config.source && (
        <figcaption className="mt-5 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {config.source}
        </figcaption>
      )}
    </figure>
  );
}

function WorksBlock({ config, featured }) {
  const limit = Number(config.limit) || 6;
  const { data, loading } = useAsync(
    () => base44.entities.Work.filter(
      { publication_status: "published", ...(featured ? { featured: true } : {}) },
      { sort: featured ? "-created_date" : "-created_date", limit },
    ),
    [limit, featured],
  );
  const items = Array.isArray(data) ? data : data?.items || [];
  if (!loading && !items.length) return null;
  return (
    <div>
      <Heading config={config} to="/catalog">{config.title}</Heading>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {(loading ? Array.from({ length: limit }) : items).map((work, index) =>
          loading ? (
            <div key={index} className="h-64 animate-pulse rounded-2xl bg-secondary" />
          ) : (
            <BookCard key={work.id} work={work} />
          ),
        )}
      </div>
    </div>
  );
}

function CategoriesBlock({ config }) {
  const { data } = useAsync(
    () => base44.entities.Category.filter({ is_active: true }, { sort: "sort_order", limit: 8 }),
    [],
  );
  const items = Array.isArray(data) ? data : data?.items || [];
  if (!items.length) return null;
  return (
    <div>
      <Heading config={config} to="/catalog">{config.title}</Heading>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((category) => (
          <Link
            key={category.id}
            to="/catalog"
            search={{ category: category.id }}
            className="group flex items-center justify-between rounded-xl border border-border/70 bg-card px-5 py-4 transition-all hover:border-primary/30 hover:shadow-md"
          >
            <span className="font-arabic text-base" dir="rtl">{category.name}</span>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
          </Link>
        ))}
      </div>
    </div>
  );
}

function AuthorsBlock({ config }) {
  const { data } = useAsync(() => base44.entities.Author.list({ sort: "name", limit: 10 }), []);
  const items = Array.isArray(data) ? data : data?.items || [];
  if (!items.length) return null;
  return (
    <div>
      <Heading config={config} to="/authors">{config.title}</Heading>
      <div className="flex gap-6 overflow-x-auto pb-2 no-scrollbar">
        {items.map((author) => (
          <Link key={author.id} to="/authors/$slug" params={{ slug: author.slug }} className="group w-32 shrink-0 text-center">
            <div className="mx-auto grid h-24 w-24 place-items-center overflow-hidden rounded-full border border-border/70 bg-secondary transition-all group-hover:border-accent group-hover:shadow-lg">
              {author.photo_url ? (
                <img src={author.photo_url} alt={author.name} className="h-full w-full object-cover" />
              ) : (
                <span className="font-arabic text-2xl text-primary">{author.name?.slice(0, 1)}</span>
              )}
            </div>
            <p className="mt-3 line-clamp-2 font-arabic text-xs leading-snug" dir="rtl">{author.name}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

function BannerBlock({ config }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-primary px-8 py-12 text-primary-foreground sm:px-14">
      <div className="absolute inset-0 bg-[radial-gradient(80%_120%_at_80%_0%,hsl(var(--accent)/0.35),transparent_60%)]" />
      <h2 className="relative max-w-2xl text-2xl font-semibold sm:text-3xl">{config.title}</h2>
      {config.text && <p className="relative mt-3 max-w-xl text-sm text-primary-foreground/80">{config.text}</p>}
      {config.cta_label && (
        <Button asChild variant="secondary" className="relative mt-6 rounded-full">
          <Link to={config.cta_url || "/catalog"}>{config.cta_label}</Link>
        </Button>
      )}
    </div>
  );
}

function CtaBlock({ config }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-secondary/40 px-8 py-12 text-center">
      <h2 className="text-2xl font-semibold">{config.title}</h2>
      {config.text && <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">{config.text}</p>}
      {config.cta_label && (
        <Button asChild className="mt-6 rounded-full">
          <Link to={config.cta_url || "/catalog"}>{config.cta_label}</Link>
        </Button>
      )}
    </div>
  );
}