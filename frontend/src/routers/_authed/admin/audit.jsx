import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { DataTable } from "@/components/admin/DataTable";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/audit")({
  component: AuditPage,
});

const ACTIONS = ["all", "create", "update", "delete", "publish", "upload", "process", "invite"];

function AuditPage() {
  const [action, setAction] = useState("all");
  const { data, loading } = useAsync(
    () => base44.entities.AuditLog.list({ sort: "-created_date", limit: 200 }),
    [],
  );
  const rows = Array.isArray(data) ? data : data?.items || [];
  const filtered = action === "all" ? rows : rows.filter((row) => row.action === action);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Журнал действий</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Критические операции сотрудников. Записи неизменяемы: редактирование и удаление запрещены на уровне доступа.
          </p>
        </div>
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIONS.map((item) => (
              <SelectItem key={item} value={item}>
                {item === "all" ? "Все действия" : item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        loading={loading}
        rows={filtered}
        empty="Записей журнала нет"
        columns={[
          { key: "action", label: "Действие", render: (row) => <StatusBadge status={row.action} /> },
          {
            key: "summary",
            label: "Описание",
            render: (row) => (
              <div>
                <p className="text-sm">{row.summary}</p>
                <p className="text-[11px] text-muted-foreground">
                  {row.entity_type} {row.entity_id ? `· ${row.entity_id.slice(0, 8)}` : ""}
                </p>
              </div>
            ),
          },
          { key: "actor_email", label: "Сотрудник", className: "text-xs text-muted-foreground" },
          { key: "created_date", label: "Когда", render: (row) => formatDate(row.created_date) },
        ]}
      />
    </div>
  );
}