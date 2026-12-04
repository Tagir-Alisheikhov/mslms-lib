import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  Boxes,
  FileText,
  FolderTree,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Mic,
  Settings,
  Users,
  ExternalLink,
} from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/AuthContext";

const NAV = [
  { to: "/admin", label: "Обзор", icon: LayoutDashboard, exact: true },
  { to: "/admin/works", label: "Произведения", icon: BookOpen },
  { to: "/admin/authors", label: "Авторы", icon: Users },
  { to: "/admin/editions", label: "Издания", icon: ListChecks },
  { to: "/admin/assets", label: "Файлы", icon: Boxes },
  { to: "/admin/categories", label: "Категории", icon: FolderTree },
  { to: "/admin/cms", label: "Страницы и блоки", icon: FileText },
  { to: "/admin/audio", label: "Аудио", icon: Mic },
  { to: "/admin/users", label: "Сотрудники", icon: Users },
  { to: "/admin/audit", label: "Журнал действий", icon: ExternalLink },
  { to: "/admin/settings", label: "Настройки", icon: Settings },
];

function NavLinks({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            activeOptions={{ exact: item.exact }}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            activeProps={{ className: "bg-secondary text-foreground font-medium" }}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-secondary/30">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-border/70 bg-background lg:flex">
        <div className="border-b border-border/70 px-5 py-4">
          <Link to="/admin">
            <BrandMark />
          </Link>
          <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Административная панель</p>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <NavLinks />
        </div>
        <div className="border-t border-border/70 px-4 py-4">
          <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          <div className="mt-3 flex gap-2">
            <Button asChild variant="outline" size="sm" className="flex-1 rounded-full">
              <Link to="/">Сайт</Link>
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full" onClick={() => logout()} aria-label="Выйти">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="lg:ps-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-xl lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Меню">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-4">
              <SheetTitle className="sr-only">Навигация</SheetTitle>
              <div className="mb-4">
                <BrandMark />
              </div>
              <NavLinks onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="text-sm font-medium">Административная панель</span>
          <Button
            variant="ghost"
            size="sm"
            className="ms-auto rounded-full text-xs"
            onClick={() => navigate({ to: "/" })}
          >
            Сайт
          </Button>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}