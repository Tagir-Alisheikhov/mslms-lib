import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";

/** Knowledge branches with the number of published works behind each one. */
export function CategoryGrid({ categories }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {categories.map((category) => (
        <Link
          key={category.id}
          to="/catalog"
          search={{ category: category.id }}
          className="group flex flex-col justify-between gap-6 rounded-xl border border-border/70 bg-card p-4 transition-all hover:border-primary/40 hover:shadow-md sm:p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="line-clamp-2 font-arabic text-sm leading-snug sm:text-base" dir="rtl">
              {category.name}
            </span>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium tabular-nums text-secondary-foreground">
            <BookOpen className="h-3 w-3" />
            {category.count ?? 0}
          </span>
        </Link>
      ))}
    </div>
  );
}