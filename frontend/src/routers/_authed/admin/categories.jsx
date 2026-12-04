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

export const Route = createFileRoute("/_authed/admin/categories")({
  component: CategoriesAdminPage,
});

const LANGS = [
  { value: "ar", label: "العربية" },
  { value: "ru", label: "Русский" },
  { value: "en", label: "English" },
];

function CategoriesAdminPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run, pending } = useAdminActions(refresh);

  const { data, loading } = useAsync(
    () => base44.entities.Category.list({ sort: "sort_order", limit: 300 }),
    [refreshKey],
  );
  const categories = Array.isArray(data) ? data : data?.items || [];

  const fields = useMemo(
    () => [
      { name: "name", label: "Название", type: "text", required: true },
      { name: "slug", label: "Slug (URL)", type: "text" },
      { name: "language", label: "Язык", type: "select", options: LANGS },
      {
        name: "parent_id",
        label: "Родительская категория",
        type: "select",
        options: categories
          .filter((category) => category.id !== editing?.id)
          .map((category) => ({ value: category.id, label: category.name })),
      },
      { name: "sort_order", label: "Порядок", type: "number" },
      { name: "is_active", label: "Показывать на сайте", type: "switch" },
      { name: "description", label: "Описание", type: "textarea" },
    ],
    [categories, editing?.id],
  );

  const save = async (values) => {
    await run(
      {
        entity: "Category",
        action: editing?.id ? "update" : "create",
        id: editing?.id,
        values: {
          ...values,
          slug: values.slug?.trim() || slugify(values.name || "category"),
          sort_order: values.sort_order ?? categories.length,
        },
      },
      editing?.id ? "Категория обновлена" : "Категория создана",
    );
    setOpen(false);
  };

  const remove = async (category) => {
    if (!window.confirm(`Удалить категорию «${category.name}»?`)) return;
    await run({ entity: "Category", action: "delete", id: category.id }, "Категория удалена");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Категории</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Древовидная классификация: от коранических наук и хадиса до философии и медицины.
          </p>
        </div>
        <Button
          className="rounded-full"
          onClick={() => {
            setEditing({ language: "ar", is_active: true, sort_order: categories.length });
            setOpen(true);
          }}
        >
          <Plus className="me-2 h-4 w-4" /> Добавить категорию
        </Button>
      </div>

      <DataTable
        loading={loading}
        rows={categories}
        empty="Категорий пока нет"
        columns={[
          {
            key: "name",
            label: "Название",
            render: (row) => (
              <div>
                <p className="font-arabic text-sm" dir="rtl">{row.name}</p>
                {row.parent_id && (
                  <p className="text-[11px] text-muted-foreground">
                    внутри: {categories.find((category) => category.id === row.parent_id)?.name || "—"}
                  </p>
                )}
              </div>
            ),
          },
          { key: "slug", label: "Slug", className: "text-xs text-muted-foreground" },
          { key: "sort_order", label: "Порядок" },
          { key: "is_active", label: "На сайте", render: (row) => (row.is_active === false ? "скрыта" : "да") },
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
        title={editing?.id ? "Редактировать категорию" : "Новая категория"}
        fields={fields}
        initial={editing}
        onSubmit={save}
        submitting={pending}
      />
    </div>
  );
}