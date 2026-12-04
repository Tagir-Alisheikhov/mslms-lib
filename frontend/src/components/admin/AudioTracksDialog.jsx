import { useEffect, useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { formatDuration } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AudioTracksDialog({ collection, open, onOpenChange, onChanged }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState({ title: "", track_number: "", duration_seconds: "", audio_url: "", description: "" });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const { run } = useAdminActions(() => setRefreshKey((key) => key + 1));

  const { data, loading } = useAsync(async () => {
    if (!collection?.id) return [];
    const result = await base44.entities.AudioTrack.filter(
      { collection_id: collection.id },
      { sort: "track_number", limit: 200 },
    );
    return Array.isArray(result) ? result : result?.items || [];
  }, [collection?.id, refreshKey]);

  const tracks = data || [];

  useEffect(() => {
    if (open) setForm({ title: "", track_number: String(tracks.length + 1), duration_seconds: "", audio_url: "", description: "" });
  }, [open]);

  const addTrack = async () => {
    if (!form.title.trim()) {
      toast.error("Укажите название записи");
      return;
    }
    setBusy(true);
    try {
      let file_uri;
      if (file) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
        file_uri = uploaded.file_uri;
      }
      await run(
        {
          entity: "AudioTrack",
          action: "create",
          values: {
            collection_id: collection.id,
            title: form.title,
            description: form.description,
            audio_url: form.audio_url || undefined,
            file_uri,
            track_number: form.track_number ? Number(form.track_number) : tracks.length + 1,
            duration_seconds: form.duration_seconds ? Number(form.duration_seconds) : undefined,
            cover_url: collection.cover_url || undefined,
          },
        },
        "Запись добавлена",
      );
      await run(
        {
          entity: "AudioCollection",
          action: "update",
          id: collection.id,
          values: { track_count: tracks.length + 1 },
        },
        "",
      );
      setFile(null);
      setForm({ title: "", track_number: String(tracks.length + 2), duration_seconds: "", audio_url: "", description: "" });
      onChanged?.();
    } catch {
      /* toast shown */
    } finally {
      setBusy(false);
    }
  };

  const removeTrack = async (track) => {
    if (!window.confirm(`Удалить запись «${track.title}»?`)) return;
    await run({ entity: "AudioTrack", action: "delete", id: track.id }, "Запись удалена");
    onChanged?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Записи коллекции</DialogTitle>
          <DialogDescription>{collection?.title}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-3 rounded-xl border border-border/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Новая запись</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Название</Label>
                <Input value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Номер</Label>
                <Input type="number" value={form.track_number} onChange={(event) => setForm((prev) => ({ ...prev, track_number: event.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Длительность, сек</Label>
                <Input type="number" value={form.duration_seconds} onChange={(event) => setForm((prev) => ({ ...prev, duration_seconds: event.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Внешний URL аудио</Label>
                <Input value={form.audio_url} onChange={(event) => setForm((prev) => ({ ...prev, audio_url: event.target.value }))} placeholder="https://…" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Или загрузить файл (приватно)</Label>
                <Input type="file" accept="audio/*" onChange={(event) => setFile(event.target.files?.[0] || null)} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Описание</Label>
                <Textarea rows={2} value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} />
              </div>
            </div>
            <Button size="sm" className="rounded-full" onClick={addTrack} disabled={busy}>
              {file ? <Upload className="me-2 h-3.5 w-3.5" /> : <Plus className="me-2 h-3.5 w-3.5" />}
              {busy ? "Сохранение…" : "Добавить запись"}
            </Button>
          </div>

          <div className="space-y-2">
            {loading ? (
              <div className="h-16 animate-pulse rounded-lg bg-secondary" />
            ) : tracks.length ? (
              tracks.map((track) => (
                <div key={track.id} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-arabic text-sm" dir="rtl">{track.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      #{track.track_number || "—"} {track.duration_seconds ? `· ${formatDuration(track.duration_seconds)}` : ""}{" "}
                      {track.file_uri ? "· файл" : track.audio_url ? "· ссылка" : ""}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => removeTrack(track)} aria-label="Удалить">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
                Записей пока нет.
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}