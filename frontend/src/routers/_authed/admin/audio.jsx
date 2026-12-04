import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ListMusic, Pencil, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { DataTable } from "@/components/admin/DataTable";
import { EntityFormDialog } from "@/components/admin/EntityFormDialog";
import { AudioTracksDialog } from "@/components/admin/AudioTracksDialog";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/admin/audio")({
  component: AudioAdminPage,
});

function AudioAdminPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [tracksFor, setTracksFor] = useState(null);
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run, pending } = useAdminActions(refresh);

  const { data, loading } = useAsync(
    () => base44.entities.AudioCollection.list({ sort: "-created_date", limit: 200 }),
    [refreshKey],
  );
  const collections = Array.isArray(data) ? data : data?.items || [];

  const { data: worksData } = useAsync(() => base44.entities.Work.list({ sort: "title", limit: 200 }), []);
  const workOptions = useMemo(
    () =>
      (Array.isArray(worksData) ? worksData : worksData?.items || []).map((work) => ({
        value: work.id,
        label: work.title,
      })),
    [worksData],
  );

  const fields = useMemo(
    () => [
      { name: "title", label: "Название коллекции", type: "text", required: true },
      { name: "author_name", label: "Лектор / чтец", type: "text" },
      { name: "language", label: "Язык", type: "select", options: [
        { value: "ar", label: "العربية" },
        { value: "ru", label: "Русский" },
        { value: "en", label: "English" },
      ] },
      { name: "status", label: "Статус", type: "select", options: [
        { value: "draft", label: "Черновик" },
        { value: "published", label: "Опубликовано" },
        { value: "archived", label: "Архив" },
      ] },
      { name: "cover_url", label: "Обложка (ссылка)", type: "text", span: 2 },
      { name: "description", label: "Описание", type: "textarea" },
      {
        name: "work_ids",
        label: "Связанные произведения",
        type: "multiselect",
        options: workOptions,
        hint: "Аудио появится отдельным блоком в начале страниц этих произведений",
      },
    ],
    [workOptions],
  );

  const save = async (values) => {
    await run(
      {
        entity: "AudioCollection",
        action: editing?.id ? "update" : "create",
        id: editing?.id,
        values: { ...values, track_count: values.track_count ?? 0 },
      },
      editing?.id ? "Коллекция обновлена" : "Коллекция создана",
    );
    setOpen(false);
  };

  const remove = async (collection) => {
    if (!window.confirm(`Удалить коллекцию «${collection.title}»? Записи останутся в базе.`)) return;
    await run({ entity: "AudioCollection", action: "delete", id: collection.id }, "Коллекция удалена");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Аудиобиблиотека</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Коллекции, серии лекций и аудиокниги с записями и порядком воспроизведения.
          </p>
        </div>
        <Button
          className="rounded-full"
          onClick={() => {
            setEditing({ language: "ar", status: "draft", track_count: 0 });
            setOpen(true);
          }}
        >
          <Plus className="me-2 h-4 w-4" /> Новая коллекция
        </Button>
      </div>

      <DataTable
        loading={loading}
        rows={collections}
        empty="Аудиоколлекций пока нет"
        columns={[
          {
            key: "title",
            label: "Коллекция",
            render: (row) => (
              <div>
                <p className="font-arabic text-sm" dir="rtl">{row.title}</p>
                <p className="font-arabic text-[11px] text-muted-foreground" dir="rtl">{row.author_name}</p>
              </div>
            ),
          },
          { key: "track_count", label: "Записей", render: (row) => row.track_count || 0 },
          { key: "status", label: "Статус", render: (row) => <StatusBadge status={row.status} /> },
        ]}
        actions={(row) => (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setTracksFor(row)} aria-label="Записи">
              <ListMusic className="h-4 w-4" />
            </Button>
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
        title={editing?.id ? "Редактировать коллекцию" : "Новая аудиоколлекция"}
        fields={fields}
        initial={editing}
        onSubmit={save}
        submitting={pending}
      />

      <AudioTracksDialog
        collection={tracksFor}
        open={Boolean(tracksFor)}
        onOpenChange={(value) => !value && setTracksFor(null)}
        onChanged={refresh}
      />
    </div>
  );
}