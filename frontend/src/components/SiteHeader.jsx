import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LayoutDashboard, LogIn, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BrandMark } from "@/components/BrandMark";
import { SearchField } from "@/components/SearchField";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/AuthContext";

const NAV = [
  { to: "/", key: "nav.home" },
  { to: "/catalog", key: "nav.catalog" },
  { to: "/authors", key: "nav.authors" },
  { to: "/shelf", key: "nav.shelf" },
];

export function SiteHeader() {
  const { t } = useI18n();
  const { user, isAuthenticated, logout, navigateToLogin } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="container-x flex h-16 items-center gap-4">
        <Link to="/" className="shrink-0">
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{ className: "bg-secondary text-foreground font-medium" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <SearchField className="relative ms-auto hidden w-64 md:block xl:w-80" />

        <div className="ms-auto flex items-center gap-1 md:ms-0">
          <div className="hidden items-center gap-1 sm:flex">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-1">
              {user?.role === "admin" && (
                <Button asChild variant="outline" size="sm" className="hidden rounded-full sm:inline-flex">
                  <Link to="/admin">
                    <LayoutDashboard className="me-2 h-4 w-4" />
                    {t("nav.admin")}
                  </Link>
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="hidden rounded-full sm:inline-flex"
                onClick={() => logout()}
              >
                <LogOut className="me-2 h-4 w-4" />
                {t("nav.signOut")}
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              className="hidden rounded-full sm:inline-flex"
              onClick={() => navigateToLogin()}
            >
              <LogIn className="me-2 h-4 w-4" />
              {t("nav.signIn")}
            </Button>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full lg:hidden" aria-label={t("nav.menu")}>
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] p-6">
              <SheetTitle className="sr-only">{t("nav.menu")}</SheetTitle>
              <div className="mb-6">
                <BrandMark />
              </div>
              <SearchField onSubmitted={() => setOpen(false)} />
              <nav className="mt-6 flex flex-col gap-1">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm text-foreground/80 hover:bg-secondary"
                    activeProps={{ className: "bg-secondary font-medium text-foreground" }}
                    activeOptions={{ exact: item.to === "/" }}
                  >
                    {t(item.key)}
                  </Link>
                ))}
              </nav>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  {t("common.language")}
                </span>
                <LanguageSwitcher />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  {t("common.theme")}
                </span>
                <ThemeToggle />
              </div>

              <div className="mt-6 border-t border-border pt-4">
                {isAuthenticated ? (
                  <div className="flex flex-col gap-2">
                    {user?.role === "admin" && (
                      <Button asChild variant="outline" onClick={() => setOpen(false)}>
                        <Link to="/admin">
                          <LayoutDashboard className="me-2 h-4 w-4" />
                          {t("nav.admin")}
                        </Link>
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => { setOpen(false); logout(); }}>
                      <LogOut className="me-2 h-4 w-4" />
                      {t("nav.signOut")}
                    </Button>
                  </div>
                ) : (
                  <Button className="w-full" onClick={() => { setOpen(false); navigateToLogin(); }}>
                    <LogIn className="me-2 h-4 w-4" />
                    {t("nav.signIn")}
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}