import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { slugify } from "@/lib/format";
import { DataTable } from "@/components/admin/DataTable";
import { EntityFormDialog } from "@/components/admin/EntityFormDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/admin/authors")({
  component: AuthorsAdminPage,
});

function AuthorsAdminPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run, pending } = useAdminActions(refresh);

  const { data, loading } = useAsync(
    () => base44.entities.Author.list({ sort: "name", limit: 300 }),
    [refreshKey],
  );
  const authors = Array.isArray(data) ? data : data?.items || [];

  const fields = useMemo(
    () => [
      { name: "name", label: "Имя (арабское)", type: "text", required: true },
      { name: "original_name", label: "Имя в другой транскрипции", type: "text" },
      { name: "slug", label: "Slug (URL)", type: "text", hint: "Пусто — сгенерируется автоматически" },
      { name: "birth_year", label: "Год рождения (х./г.)", type: "number" },
      { name: "death_year", label: "Год смерти (х./г.)", type: "number" },
      { name: "photo_url", label: "Ссылка на портрет", type: "text", span: 2 },
      { name: "name_variants", label: "Варианты написания", type: "tags", hint: "Через запятую: транслитерации, куньи" },
      { name: "biography", label: "Биография", type: "textarea", rows: 6 },
    ],
    [],
  );

  const save = async (values) => {
    await run(
      {
        entity: "Author",
        action: editing?.id ? "update" : "create",
        id: editing?.id,
        values: { ...values, slug: values.slug?.trim() || slugify(values.name || "author") },
      },
      editing?.id ? "Автор обновлён" : "Автор создан",
    );
    setOpen(false);
  };

  const remove = async (author) => {
    if (!window.confirm(`Удалить автора «${author.name}»?`)) return;
    await run({ entity: "Author", action: "delete", id: author.id }, "Автор удалён");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Авторы</h1>
          <p className="mt-1 text-sm text-muted-foreground">Биографии, варианты написания и связи с произведениями.</p>
        </div>
        <Button
          className="rounded-full"
          onClick={() => {
            setEditing({});
            setOpen(true);
          }}
        >
          <Plus className="me-2 h-4 w-4" /> Добавить автора
        </Button>
      </div>

      <DataTable
        loading={loading}
        rows={authors}
        empty="Авторов пока нет"
        columns={[
          {
            key: "name",
            label: "Имя",
            render: (row) => (
              <div>
                <p className="font-arabic text-sm" dir="rtl">{row.name}</p>
                {row.original_name && <p className="text-xs text-muted-foreground">{row.original_name}</p>}
              </div>
            ),
          },
          { key: "slug", label: "Slug", className: "text-xs text-muted-foreground" },
          {
            key: "years",
            label: "Годы",
            render: (row) => [row.birth_year, row.death_year].filter(Boolean).join("–") || "—",
          },
          {
            key: "name_variants",
            label: "Варианты",
            render: (row) => (row.name_variants || []).length || "—",
          },
        ]}
        actions={(row) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setEditing(row);
                setOpen(true);
              }}
              aria-label="Изменить"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => remove(row)} aria-label="Удалить">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}
      />

      <EntityFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing?.id ? "Редактировать автора" : "Новый автор"}
        fields={fields}
        initial={editing}
        onSubmit={save}
        submitting={pending}
      />
    </div>
  );
}