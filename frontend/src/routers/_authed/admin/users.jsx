import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { DataTable } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/users")({
  component: UsersPage,
});

function UsersPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [busy, setBusy] = useState(false);

  const { data, loading } = useAsync(() => base44.entities.User.list(), [refreshKey]);
  const users = Array.isArray(data) ? data : data?.items || [];

  const invite = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await base44.users.inviteUser(email.trim(), role);
      toast.success("Приглашение отправлено");
      setEmail("");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      toast.error(error?.message || "Не удалось отправить приглашение");
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (user, nextRole) => {
    try {
      await base44.entities.User.update(user.id, { role: nextRole });
      toast.success("Роль обновлена");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      toast.error(error?.message || "Не удалось изменить роль");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Сотрудники</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Приглашения создаются одноразовой ссылкой на e-mail. Публичной регистрации сотрудников нет.
        </p>
      </div>

      <form onSubmit={invite} className="flex flex-wrap items-end gap-3 rounded-xl border border-border/70 bg-card p-5">
        <div className="min-w-[240px] flex-1 space-y-1.5">
          <label className="text-xs text-muted-foreground" htmlFor="invite-email">E-mail сотрудника</label>
          <Input
            id="invite-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
          />
        </div>
        <div className="w-44 space-y-1.5">
          <label className="text-xs text-muted-foreground">Роль</label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Администратор библиотеки</SelectItem>
              <SelectItem value="user">Читатель (без доступа к панели)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" className="rounded-full" disabled={busy}>
          <UserPlus className="me-2 h-4 w-4" /> {busy ? "Отправка…" : "Пригласить"}
        </Button>
      </form>

      <DataTable
        loading={loading}
        rows={users}
        empty="Сотрудников пока нет"
        columns={[
          {
            key: "email",
            label: "Сотрудник",
            render: (row) => (
              <div>
                <p className="text-sm">{row.full_name || "—"}</p>
                <p className="text-xs text-muted-foreground">{row.email}</p>
              </div>
            ),
          },
          {
            key: "role",
            label: "Роль",
            render: (row) => (
              <Select value={row.role || "user"} onValueChange={(value) => changeRole(row, value)}>
                <SelectTrigger className="h-8 w-44 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Администратор библиотеки</SelectItem>
                  <SelectItem value="user">Читатель (без доступа к панели)</SelectItem>
                </SelectContent>
              </Select>
            ),
          },
          { key: "created_date", label: "Добавлен", render: (row) => formatDate(row.created_date) },
        ]}
      />

      <p className="text-xs text-muted-foreground">
        Панель доступна только роли «Администратор»: она видит и изменяет все данные библиотеки, включая журнал
        действий и настройки. Остальные пользователи работают только с публичным сайтом.
      </p>
    </div>
  );
}