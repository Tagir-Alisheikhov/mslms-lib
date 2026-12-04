import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, PlayCircle, Trash2, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { processAsset } from "@/lib/server-fns";
import { loadSettings } from "@/lib/settings";
import { DataTable } from "@/components/admin/DataTable";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatBytes } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/assets")({
  component: AssetsAdminPage,
});

const ASSET_TYPES = ["pdf", "epub", "docx", "txt", "image", "audio", "video", "cover", "other"];
const VISIBILITY = [
  { value: "public", label: "Публичный — доступен читателям" },
  { value: "restricted", label: "Ограниченный — только для сотрудников" },
  { value: "private", label: "Приватный — только администраторы" },
];

function AssetsAdminPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [form, setForm] = useState({ edition_id: "", asset_type: "pdf", visibility: "public", language: "ar" });
  const refresh = () => setRefreshKey((key) => key + 1);
  const { run } = useAdminActions(refresh);
  const process = useServerFn(processAsset);

  const { data, loading } = useAsync(async () => {
    const [assets, editions, works] = await Promise.all([
      base44.entities.Asset.list({ sort: "-created_date", limit: 200 }),
      base44.entities.Edition.list({ limit: 400 }),
      base44.entities.Work.list({ limit: 400 }),
    ]);
    const pick = (value) => (Array.isArray(value) ? value : value?.items || []);
    return { assets: pick(assets), editions: pick(editions), works: pick(works) };
  }, [refreshKey]);

  const assets = data?.assets || [];
  const editions = data?.editions || [];
  const works = data?.works || [];

  const editionLabel = useMemo(
    () => (id) => {
      const edition = editions.find((item) => item.id === id);
      if (!edition) return "—";
      const work = works.find((item) => item.id === edition.work_id);
      return `${work?.title || "—"} · ${edition.title}`;
    },
    [editions, works],
  );

  const upload = async () => {
    if (!file) {
      toast.error("Выберите файл");
      return;
    }
    const settings = await loadSettings();
    const maxMb = Number(settings.upload_max_mb) || 200;
    if (file.size > maxMb * 1024 * 1024) {
      toast.error(`Файл больше допустимых ${maxMb} МБ`);
      return;
    }
    const extension = (file.name.split(".").pop() || "").toLowerCase();
    const allowed = String(settings.allowed_formats || "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (allowed.length && !allowed.includes(extension)) {
      toast.error(`Формат .${extension} не разрешён настройками`);
      return;
    }
    setBusy(true);
    try {
      setStatusText("Загрузка в приватное хранилище…");
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      setStatusText("Создание записи файла…");
      await run(
        {
          entity: "Asset",
          action: "create",
          values: {
            edition_id: form.edition_id || undefined,
            asset_type: form.asset_type,
            original_filename: file.name,
            file_uri,
            mime_type: file.type || "application/octet-stream",
            file_size: file.size,
            status: "quarantined",
            visibility: form.visibility,
            language: form.language,
          },
        },
        "Файл загружен и помещён в карантин",
      );
      setFile(null);
      setUploadOpen(false);
    } catch {
      /* toast already shown */
    } finally {
      setBusy(false);
      setStatusText("");
    }
  };

  const runProcessing = async (asset) => {
    try {
      toast.info("Проверка файла и вычисление контрольной суммы…");
      await process({ data: { assetId: asset.id } });
      toast.success("Файл проверен и готов к выдаче");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Обработка не удалась");
      refresh();
    }
  };

  const remove = async (asset) => {
    if (!window.confirm(`Удалить запись файла «${asset.original_filename || asset.id}»? Оригинал в хранилище не удаляется.`)) return;
    await run({ entity: "Asset", action: "delete", id: asset.id }, "Запись файла удалена");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Файловое хранилище</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Загрузка, карантин, проверка контрольной суммы и выдача по требованию.
          </p>
        </div>
        <Button className="rounded-full" onClick={() => setUploadOpen(true)}>
          <Upload className="me-2 h-4 w-4" /> Загрузить файл
        </Button>
      </div>

      <DataTable
        loading={loading}
        rows={assets}
        empty="Файлов пока нет"
        columns={[
          {
            key: "original_filename",
            label: "Файл",
            render: (row) => (
              <div>
                <p className="text-sm">{row.original_filename || "—"}</p>
                <p className="text-[11px] text-muted-foreground">{editionLabel(row.edition_id)}</p>
              </div>
            ),
          },
          { key: "asset_type", label: "Тип", render: (row) => row.asset_type?.toUpperCase() },
          { key: "file_size", label: "Размер", render: (row) => formatBytes(row.file_size || 0) },
          { key: "status", label: "Статус", render: (row) => <StatusBadge status={row.status} /> },
          { key: "visibility", label: "Доступ", render: (row) => row.visibility || "—" },
          {
            key: "checksum",
            label: "SHA-256",
            render: (row) =>
              row.checksum ? (
                <span className="font-mono text-[10px] text-muted-foreground">{row.checksum.slice(0, 12)}…</span>
              ) : (
                "—"
              ),
          },
        ]}
        actions={(row) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => runProcessing(row)}
              aria-label="Проверить и подготовить"
              title="Проверить и подготовить"
            >
              <PlayCircle className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => remove(row)} aria-label="Удалить">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}
      />

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Загрузка файла</DialogTitle>
            <DialogDescription>
              Файл сохраняется в приватном хранилище (stored privately). Доступ читателям выдаётся только после проверки.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Издание</Label>
              <Select
                value={form.edition_id}
                onValueChange={(value) => setForm((prev) => ({ ...prev, edition_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Без привязки" />
                </SelectTrigger>
                <SelectContent>
                  {editions.map((edition) => (
                    <SelectItem key={edition.id} value={edition.id}>
                      {editionLabel(edition.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Тип файла</Label>
                <Select
                  value={form.asset_type}
                  onValueChange={(value) => setForm((prev) => ({ ...prev, asset_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSET_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Доступ</Label>
                <Select
                  value={form.visibility}
                  onValueChange={(value) => setForm((prev) => ({ ...prev, visibility: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VISIBILITY.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Файл</Label>
              <Input type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} />
              {file && (
                <p className="text-[11px] text-muted-foreground">
                  {file.name} · {formatBytes(file.size)}
                </p>
              )}
            </div>
            {statusText && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> {statusText}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setUploadOpen(false)} disabled={busy}>
                Отмена
              </Button>
              <Button onClick={upload} disabled={busy}>
                {busy ? "Загрузка…" : "Загрузить"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}