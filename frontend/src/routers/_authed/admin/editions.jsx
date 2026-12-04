import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { DataTable } from "@/components/admin/DataTable";
import { EntityFormDialog } from "@/components/admin/EntityFormDialog";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/admin/editions")({
  component: EditionsAdminPage,
});

const TYPES = [
  { value: "original", label: "Оригинал" },
  { value: "translation", label: "Перевод" },
  { value: "revised", label: "Исправленное" },
  { value: "annotated", label: "С комментарием" },
  { value: "manuscript", label: "Рукопись" },
  { value: "reprint", label: "Переиздание" },
  { value: "other", label: "Другое" },
];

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

function EditionsAdminPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run, pending } = useAdminActions(refresh);

  const { data, loading } = useAsync(async () => {
    const [editions, works] = await Promise.all([
      base44.entities.Edition.list({ sort: "-created_date", limit: 300 }),
      base44.entities.Work.list({ sort: "title", limit: 400 }),
    ]);
    const pick = (value) => (Array.isArray(value) ? value : value?.items || []);
    return { editions: pick(editions), works: pick(works) };
  }, [refreshKey]);

  const editions = data?.editions || [];
  const works = data?.works || [];
  const workTitle = (id) => works.find((work) => work.id === id)?.title || "—";

  const fields = useMemo(
    () => [
      {
        name: "work_id",
        label: "Произведение",
        type: "select",
        required: true,
        options: works.map((work) => ({ value: work.id, label: work.title })),
      },
      { name: "title", label: "Название издания", type: "text", required: true },
      { name: "edition_type", label: "Тип издания", type: "select", options: TYPES },
      { name: "language", label: "Язык", type: "select", options: LANGS },
      { name: "status", label: "Статус", type: "select", options: STATUSES },
      { name: "publisher", label: "Издательство", type: "text" },
      { name: "publication_year", label: "Год издания", type: "number" },
      { name: "volume_number", label: "Номер тома", type: "number" },
      { name: "editor", label: "Редактор / исследователь", type: "text" },
      { name: "translator", label: "Переводчик", type: "text" },
      { name: "cover_url", label: "Обложка (ссылка)", type: "text", span: 2 },
      { name: "description", label: "Описание издания", type: "textarea" },
    ],
    [works],
  );

  const save = async (values) => {
    await run(
      {
        entity: "Edition",
        action: editing?.id ? "update" : "create",
        id: editing?.id,
        values,
      },
      editing?.id ? "Издание обновлено" : "Издание создано",
    );
    setOpen(false);
  };

  const remove = async (edition) => {
    if (!window.confirm(`Удалить издание «${edition.title}»? Файлы издания останутся в хранилище.`)) return;
    await run({ entity: "Edition", action: "delete", id: edition.id }, "Издание удалено");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Издания</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Конкретные издания, переводы и редакции произведений.
          </p>
        </div>
        <Button
          className="rounded-full"
          disabled={!works.length}
          onClick={() => {
            setEditing({ edition_type: "original", language: "ar", status: "draft" });
            setOpen(true);
          }}
        >
          <Plus className="me-2 h-4 w-4" /> Добавить издание
        </Button>
      </div>

      {!works.length && (
        <p className="rounded-xl border border-dashed border-border bg-secondary/40 px-5 py-4 text-sm text-muted-foreground">
          Сначала создайте произведение — издание всегда принадлежит произведению.
        </p>
      )}

      <DataTable
        loading={loading}
        rows={editions}
        empty="Изданий пока нет"
        columns={[
          {
            key: "title",
            label: "Издание",
            render: (row) => (
              <div>
                <p className="text-sm">{row.title}</p>
                <p className="font-arabic text-xs text-muted-foreground" dir="rtl">{workTitle(row.work_id)}</p>
              </div>
            ),
          },
          { key: "edition_type", label: "Тип", render: (row) => TYPES.find((type) => type.value === row.edition_type)?.label || "—" },
          { key: "language", label: "Язык", render: (row) => row.language?.toUpperCase() || "—" },
          {
            key: "meta",
            label: "Выходные данные",
            render: (row) => [row.publisher, row.publication_year, row.volume_number ? `т. ${row.volume_number}` : null].filter(Boolean).join(" · ") || "—",
          },
          { key: "status", label: "Статус", render: (row) => <StatusBadge status={row.status} /> },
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
        title={editing?.id ? "Редактировать издание" : "Новое издание"}
        fields={fields}
        initial={editing}
        onSubmit={save}
        submitting={pending}
      />
    </div>
  );
}