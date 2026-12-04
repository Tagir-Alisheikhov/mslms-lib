import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { slugify } from "@/lib/format";
import { DataTable } from "@/components/admin/DataTable";
import { EntityFormDialog } from "@/components/admin/EntityFormDialog";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authed/admin/works")({
  component: WorksAdminPage,
});

const LANGS = [
  { value: "ar", label: "العربية" },
  { value: "ru", label: "Русский" },
  { value: "en", label: "English" },
];

const STATUSES = [
  { value: "draft", label: "Черновик" },
  { value: "published", label: "Опубликовано" },
  { value: "archived", label: "Архив" },
];

function WorksAdminPage() {
  const { t } = useI18n();
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run, pending } = useAdminActions(refresh);

  const { data, loading } = useAsync(async () => {
    const [works, authors, categories] = await Promise.all([
      base44.entities.Work.list({ sort: "-created_date", limit: 200 }),
      base44.entities.Author.list({ sort: "name", limit: 300 }),
      base44.entities.Category.list({ sort: "sort_order", limit: 200 }),
    ]);
    const pick = (value) => (Array.isArray(value) ? value : value?.items || []);
    return { works: pick(works), authors: pick(authors), categories: pick(categories) };
  }, [refreshKey]);

  const works = data?.works || [];
  const authors = data?.authors || [];
  const categories = data?.categories || [];

  const fields = useMemo(
    () => [
      { name: "title", label: "Название", type: "text", required: true },
      { name: "original_title", label: "Оригинальное название", type: "text" },
      { name: "slug", label: "Slug (URL)", type: "text", hint: "Оставьте пустым — сгенерируется из названия" },
      { name: "language", label: "Язык произведения", type: "select", options: LANGS },
      { name: "publication_status", label: "Статус", type: "select", options: STATUSES },
      { name: "featured", label: "Избранное редакции", type: "switch" },
      { name: "description", label: "Описание", type: "textarea" },
      {
        name: "author_ids",
        label: "Авторы",
        type: "multiselect",
        options: authors.map((author) => ({ value: author.id, label: author.name })),
        hint: "Связь сохраняется в отдельной таблице с ролью «author»",
      },
      {
        name: "category_ids",
        label: "Категории",
        type: "multiselect",
        options: categories.map((category) => ({ value: category.id, label: category.name })),
      },
    ],
    [authors, categories],
  );

  const openCreate = () => {
    setEditing({ language: "ar", publication_status: "draft", featured: false });
    setOpen(true);
  };

  const openEdit = (work) => {
    setEditing(work);
    setOpen(true);
  };

  const save = async (values) => {
    const payload = {
      ...values,
      slug: values.slug?.trim() || slugify(values.title || "work"),
      author_names: (values.author_ids || [])
        .map((id) => authors.find((author) => author.id === id)?.name)
        .filter(Boolean),
      views: values.views ?? 0,
    };
    const saved = await run(
      {
        entity: "Work",
        action: editing?.id ? "update" : "create",
        id: editing?.id,
        values: payload,
      },
      editing?.id ? "Произведение обновлено" : "Произведение создано",
    );
    const workId = saved?.id || editing?.id;
    if (workId) {
      try {
        await base44.entities.WorkContributor.deleteMany({ work_id: workId });
        if (payload.author_ids?.length) {
          await base44.entities.WorkContributor.bulkCreate(
            payload.author_ids.map((authorId) => ({
              work_id: workId,
              author_id: authorId,
              author_name: authors.find((author) => author.id === authorId)?.name || "",
              role: "author",
            })),
          );
        }
      } catch {
        /* contributors are secondary to the work record */
      }
    }
    setOpen(false);
    refresh();
  };

  const remove = async (work) => {
    if (!window.confirm(`Удалить «${work.title}» вместе со связями авторов?`)) return;
    await run({ entity: "Work", action: "delete", id: work.id }, "Произведение удалено");
    try {
      await base44.entities.WorkContributor.deleteMany({ work_id: work.id });
    } catch {
      /* ignore */
    }
    refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Произведения</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Интеллектуальные произведения независимо от конкретных изданий и файлов.
          </p>
        </div>
        <Button className="rounded-full" onClick={openCreate}>
          <Plus className="me-2 h-4 w-4" /> Добавить произведение
        </Button>
      </div>

      <DataTable
        loading={loading}
        rows={works}
        empty="Произведений пока нет"
        columns={[
          {
            key: "title",
            label: "Название",
            render: (row) => (
              <div>
                <p className="font-arabic text-sm" dir="rtl">{row.title}</p>
                {row.original_title && row.original_title !== row.title && (
                  <p className="text-xs text-muted-foreground">{row.original_title}</p>
                )}
              </div>
            ),
          },
          {
            key: "author_names",
            label: "Авторы",
            render: (row) => (
              <span className="font-arabic text-xs text-muted-foreground" dir="rtl">
                {(row.author_names || []).join("، ") || "—"}
              </span>
            ),
          },
          { key: "language", label: "Язык", render: (row) => row.language?.toUpperCase() || "—" },
          { key: "publication_status", label: "Статус", render: (row) => <StatusBadge status={row.publication_status} /> },
          { key: "featured", label: "Избранное", render: (row) => (row.featured ? "да" : "—") },
        ]}
        actions={(row) => (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label={t("common.edit")}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => remove(row)} aria-label={t("common.delete")}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}
      />

      <EntityFormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing?.id ? "Редактировать произведение" : "Новое произведение"}
        fields={fields}
        initial={editing}
        onSubmit={save}
        submitting={pending}
      />
    </div>
  );
}