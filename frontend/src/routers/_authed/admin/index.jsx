import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Boxes, BookOpen, FileText, HardDrive, Mic, Users } from "lucide-react";
import { getAdminStats } from "@/lib/server-fns";
import { useAsync } from "@/lib/useAsync";
import { formatBytes, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const Route = createFileRoute("/_authed/admin/")({
  component: DashboardPage,
});

function Card({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function DashboardPage() {
  const stats = useServerFn(getAdminStats);
  const { data, loading, error } = useAsync(() => stats(), []);

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        Не удалось загрузить показатели: {error.message}
      </div>
    );
  }

  const counts = data?.counts || {};
  const byStatus = data?.byStatus || {};
  const chartData = Object.entries(byStatus).map(([status, row]) => ({
    status,
    count: row.count || 0,
  }));
  const processing = (byStatus.processing?.count || 0) + (byStatus.quarantined?.count || 0) + (byStatus.pending?.count || 0);
  const failures = byStatus.failed?.count || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Обзор библиотеки</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Состояние каталога, файлового хранилища и фоновой обработки.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card icon={BookOpen} label="Произведения" value={loading ? "…" : counts.works || 0} hint={`${counts.published || 0} опубликовано · ${counts.drafts || 0} черновиков`} />
        <Card icon={FileText} label="Издания" value={loading ? "…" : counts.editions || 0} />
        <Card icon={Users} label="Авторы" value={loading ? "…" : counts.authors || 0} />
        <Card icon={Boxes} label="Файлы" value={loading ? "…" : counts.assets || 0} hint={formatBytes(data?.totalBytes || 0)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card icon={FileText} label="Страницы CMS" value={loading ? "…" : counts.pages || 0} />
        <Card icon={Mic} label="Аудиозаписи" value={loading ? "…" : counts.tracks || 0} />
        <Card icon={HardDrive} label="Объём хранилища" value={loading ? "…" : formatBytes(data?.totalBytes || 0)} hint="оригиналы и производные" />
        <Card icon={AlertTriangle} label="Требуют внимания" value={loading ? "…" : processing + failures} hint={`${processing} в обработке · ${failures} с ошибкой`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-xl border border-border/70 bg-card p-5">
          <h2 className="text-sm font-semibold">Файлы по статусам</h2>
          <p className="mt-1 text-xs text-muted-foreground">Пайплайн: карантин → проверка → готов к выдаче.</p>
          <div className="mt-4 h-56">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={entry.status === "failed" ? "hsl(var(--destructive))" : "hsl(var(--primary))"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="grid h-full place-items-center text-xs text-muted-foreground">
                Файлы ещё не загружались.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Последние действия</h2>
            <Link to="/admin/audit" className="text-xs text-muted-foreground hover:text-foreground">
              Весь журнал
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="h-24 animate-pulse rounded-lg bg-secondary" />
            ) : data?.recent?.length ? (
              data.recent.map((entry) => (
                <div key={entry.id} className="border-b border-border/60 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={entry.action} />
                    <span className="text-[10px] text-muted-foreground">{formatDate(entry.created_date)}</span>
                  </div>
                  <p className="mt-1 text-xs text-foreground/80">{entry.summary}</p>
                  <p className="text-[10px] text-muted-foreground">{entry.actor_email}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">Пока нет записей журнала.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}