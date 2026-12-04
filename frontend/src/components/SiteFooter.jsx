import { Link } from "@tanstack/react-router";
import { BrandMark } from "@/components/BrandMark";
import { useI18n } from "@/lib/i18n";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="mt-20 border-t border-border/70 bg-secondary/40">
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm space-y-4">
          <BrandMark />
          <p className="text-sm leading-relaxed text-muted-foreground">{t("footer.rights")}</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("footer.sections")}
          </p>
          <ul className="space-y-2 text-sm">
            {[
              { to: "/catalog", key: "nav.catalog" },
              { to: "/authors", key: "nav.authors" },
              { to: "/shelf", key: "nav.shelf" },
            ].map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-foreground/75 transition-colors hover:text-foreground">
                  {t(l.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("footer.about")}
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/shelf" className="text-foreground/75 transition-colors hover:text-foreground">
                {t("nav.shelf")}
              </Link>
            </li>
            <li>
              <Link to="/p/about" className="text-foreground/75 transition-colors hover:text-foreground">
                {t("footer.about")}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Turāth</span>
          <span className="font-arabic">مكتبة التراث العلمي</span>
        </div>
      </div>
    </footer>
  );
}