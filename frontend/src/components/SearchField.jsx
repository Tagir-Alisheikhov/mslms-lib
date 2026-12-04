import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The library's single search entry point. Every surface (hero, header, burger
 * menu) renders this component and lands on the filtered catalog page, so the
 * behaviour and the query handling stay identical everywhere.
 */
export function SearchField({ variant = "inline", onSubmitted, className }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const hero = variant === "hero";

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate({ to: "/catalog", search: { q } });
    onSubmitted?.(q);
  };

  return (
    <form
      onSubmit={submit}
      className={cn(hero ? "flex w-full flex-col gap-3 sm:flex-row" : "relative w-full", className)}
    >
      <div className="relative w-full flex-1">
        <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("search.placeholder")}
          aria-label={t("common.search")}
          className={cn(
            "ps-11",
            hero
              ? "h-12 rounded-full border-border/70 bg-background/80 text-base shadow-sm"
              : "h-10 rounded-full border-border/70 bg-secondary/60 focus-visible:bg-background",
          )}
        />
      </div>
      {hero ? (
        <Button type="submit" size="lg" className="h-12 w-full rounded-full px-6 sm:w-auto">
          {t("common.search")}
          <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" />
        </Button>
      ) : null}
    </form>
  );
}