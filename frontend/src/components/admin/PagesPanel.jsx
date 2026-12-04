import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, ExternalLink } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { slugify, formatDate } from "@/lib/format";
import { DataTable } from "@/components/admin/DataTable";
import { EntityFormDialog } from "@/components/admin/EntityFormDialog";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { CmsEditor } from "@/components/admin/CmsEditor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "@tanstack/react-router";

const PAGE_FIELDS = [
  { name: "title", label: "Название страницы", type: "text", required: true },
  { name: "slug", label: "Slug (URL)", type: "text", hint: "Например: about → /p/about" },
  { name: "language", label: "Язык", type: "select", options: [
    { value: "ar", label: "العربية" },
    { value: "ru", label: "Русский" },
    { value: "en", label: "English" },
  ] },
  { name: "status", label: "Статус", type: "select", options: [
    { value: "draft", label: "Черновик" },
    { value: "published", label: "Опубликовано" },
  ] },
  { name: "seo_title", label: "SEO title", type: "text", span: 2 },
  { name: "seo_description", label: "SEO description", type: "textarea", rows: 2 },
];

export function PagesPanel() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingPage, setEditingPage] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [meta, setMeta] = useState({});
  const [sections, setSections] = useState([]);
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run, pending } = useAdminActions(refresh);

  const { data, loading } = useAsync(
    () => base44.entities.Page.list({ sort: "-updated_date", limit: 100 }),
    [refreshKey],
  );
  const pages = Array.isArray(data) ? data : data?.items || [];

  useEffect(() => {
    if (!editingPage) return;
    setMeta({
      title: editingPage.title || "",
      slug: editingPage.slug || "",
      language: editingPage.language || "ru",
      status: editingPage.status || "draft",
      seo_title: editingPage.seo_title || "",
      seo_description: editingPage.seo_description || "",
      is_home: Boolean(editingPage.is_home),
    });
    setSections(editingPage.sections || []);
  }, [editingPage]);

  const createPage = async (values) => {
    await run(
      {
        entity: "Page",
        action: "create",
        values: {
          ...values,
          slug: values.slug?.trim() || slugify(values.title || "page"),
          sections: [],
        },
      },
      "Страница создана",
    );
    setCreateOpen(false);
    setCreating(false);
  };

  const savePage = async () => {
    await run(
      {
        entity: "Page",
        action: "update",
        id: editingPage.id,
        values: {
          ...meta,
          slug: meta.slug?.trim() || slugify(meta.title || "page"),
          sections,
          published_at: meta.status === "published" ? new Date().toISOString() : editingPage.published_at,
        },
      },
      "Страница сохранена",
    );
    setEditorOpen(false);
    setEditingPage(null);
  };

  const removePage = async (page) => {
    if (!window.confirm(`Удалить страницу «${page.title}»?`)) return;
    await run({ entity: "Page", action: "delete", id: page.id }, "Страница удалена");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Страницы и блоки</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Содержимое публичного сайта без изменения кода: секции, типизированные блоки, SEO и публикация.
          </p>
        </div>
        <Button className="rounded-full" onClick={() => setCreateOpen(true)}>
          <Plus className="me-2 h-4 w-4" /> Новая страница
        </Button>
      </div>

      <DataTable
        loading={loading}
        rows={pages}
        empty="Страниц пока нет"
        columns={[
          {
            key: "title",
            label: "Страница",
            render: (row) => (
              <div>
                <p className="text-sm">{row.title}</p>
                <p className="text-[11px] text-muted-foreground">/p/{row.slug}{row.is_home ? " · главная" : ""}</p>
              </div>
            ),
          },
          { key: "status", label: "Статус", render: (row) => <StatusBadge status={row.status} /> },
          {
            key: "sections",
            label: "Секций / блоков",
            render: (row) =>
              `${(row.sections || []).length} / ${(row.sections || []).reduce((sum, section) => sum + (section.blocks || []).length, 0)}`,
          },
          { key: "updated_date", label: "Изменена", render: (row) => formatDate(row.updated_date) },
        ]}
        actions={(row) => (
          <div className="flex justify-end gap-1">
            {row.status === "published" && (
              <Button asChild variant="ghost" size="icon" aria-label="Открыть на сайте">
                <Link to="/p/$slug" params={{ slug: row.slug }} target="_blank">
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setEditingPage(row);
                setEditorOpen(true);
              }}
              aria-label="Изменить"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => removePage(row)} aria-label="Удалить">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}
      />

      <EntityFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Новая страница"
        fields={PAGE_FIELDS}
        initial={{ language: "ru", status: "draft" }}
        onSubmit={createPage}
        submitting={pending || creating}
      />

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Редактор страницы</DialogTitle>
          </DialogHeader>
          {editingPage && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Название</Label>
                  <Input value={meta.title || ""} onChange={(event) => setMeta((prev) => ({ ...prev, title: event.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Slug</Label>
                  <Input value={meta.slug || ""} onChange={(event) => setMeta((prev) => ({ ...prev, slug: event.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Статус</Label>
                  <Select value={meta.status || "draft"} onValueChange={(value) => setMeta((prev) => ({ ...prev, status: value }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Черновик</SelectItem>
                      <SelectItem value="published">Опубликовано</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Главная страница</Label>
                  <div className="flex h-9 items-center gap-2">
                    <Switch
                      checked={Boolean(meta.is_home)}
                      onCheckedChange={(checked) => setMeta((prev) => ({ ...prev, is_home: checked }))}
                    />
                    <span className="text-xs text-muted-foreground">использовать как домашнюю</span>
                  </div>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs text-muted-foreground">SEO description</Label>
                  <Textarea
                    rows={2}
                    value={meta.seo_description || ""}
                    onChange={(event) => setMeta((prev) => ({ ...prev, seo_description: event.target.value }))}
                  />
                </div>
              </div>

              <CmsEditor sections={sections} onChange={setSections} />

              <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
                <Button variant="ghost" onClick={() => setEditorOpen(false)}>Закрыть</Button>
                <Button onClick={savePage} disabled={pending}>{pending ? "Сохранение…" : "Сохранить страницу"}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}