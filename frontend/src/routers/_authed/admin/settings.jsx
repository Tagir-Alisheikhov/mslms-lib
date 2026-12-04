import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAsync } from "@/lib/useAsync";
import { useAdminActions } from "@/lib/useAdminActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/admin/settings")({
  component: SettingsPage,
});

const DEFINITIONS = [
  { key: "site_name", label: "Название библиотеки", group: "Общее", type: "string", fallback: "Turāth" },
  {
    key: "default_language",
    label: "Язык по умолчанию",
    group: "Общее",
    type: "select",
    options: ["ar", "ru", "en"],
    fallback: "ru",
  },
  { key: "search_rrf_k", label: "RRF k (сглаживание рангов)", group: "Поиск", type: "number", fallback: "60" },
  { key: "search_page_size", label: "Результатов на страницу каталога", group: "Поиск", type: "number", fallback: "18" },
  { key: "upload_max_mb", label: "Максимальный размер файла, МБ", group: "Загрузки", type: "number", fallback: "200" },
  {
    key: "allowed_formats",
    label: "Разрешённые расширения",
    group: "Загрузки",
    type: "string",
    fallback: "pdf,epub,docx,txt,jpg,jpeg,png,webp,mp3,m4a,mp4",
  },
  { key: "public_downloads", label: "Разрешать публичную выдачу файлов", group: "Загрузки", type: "boolean", fallback: "true" },
  {
    key: "player_style",
    label: "Стиль плеера",
    group: "Интерфейс",
    type: "select",
    options: ["spotify", "glass", "classic"],
    optionLabels: {
      spotify: "Spotify — тёмный док",
      glass: "Стекло — светлая панель",
      classic: "Классика — полоса в цветах библиотеки",
    },
    fallback: "spotify",
  },
];

function SettingsPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [values, setValues] = useState({});
  const { run, pending } = useAdminActions(() => setRefreshKey((key) => key + 1));

  const { data, loading } = useAsync(
    () => base44.entities.SiteSetting.list({ limit: 100 }),
    [refreshKey],
  );

  useEffect(() => {
    const stored = {};
    (Array.isArray(data) ? data : data?.items || []).forEach((item) => {
      stored[item.key] = item.value;
    });
    const next = {};
    DEFINITIONS.forEach((definition) => {
      next[definition.key] = stored[definition.key] ?? definition.fallback;
    });
    setValues(next);
  }, [data]);

  const existing = Array.isArray(data) ? data : data?.items || [];

  const save = async () => {
    try {
      for (const definition of DEFINITIONS) {
        const record = existing.find((item) => item.key === definition.key);
        const payload = {
          key: definition.key,
          label: definition.label,
          value: String(values[definition.key] ?? ""),
          value_type: definition.type === "number" ? "number" : definition.type === "boolean" ? "boolean" : definition.type === "select" ? "select" : "string",
          group:
            definition.group === "Поиск"
              ? "search"
              : definition.group === "Загрузки"
                ? "uploads"
                : definition.group === "Интерфейс"
                  ? "interface"
                  : "general",
          options: definition.options,
        };
        await run(
          { entity: "SiteSetting", action: record ? "update" : "create", id: record?.id, values: payload },
          "Настройки сохранены",
        );
      }
      setRefreshKey((key) => key + 1);
    } catch {
      /* toast shown */
    }
  };

  const groups = [...new Set(DEFINITIONS.map((definition) => definition.group))];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Настройки системы</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Только безопасные параметры. Секреты, ключи и пароли здесь не хранятся и не отображаются.
          </p>
        </div>
        <Button className="rounded-full" onClick={save} disabled={pending || loading}>
          {pending ? "Сохранение…" : "Сохранить настройки"}
        </Button>
      </div>

      {groups.map((group) => (
        <div key={group} className="rounded-xl border border-border/70 bg-card p-5">
          <h2 className="text-sm font-semibold">{group}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {DEFINITIONS.filter((definition) => definition.group === group).map((definition) => (
              <div key={definition.key} className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">{definition.label}</Label>
                {definition.type === "boolean" ? (
                  <div className="flex h-9 items-center">
                    <Switch
                      checked={values[definition.key] === "true"}
                      onCheckedChange={(checked) =>
                        setValues((prev) => ({ ...prev, [definition.key]: String(checked) }))
                      }
                    />
                  </div>
                ) : definition.type === "select" ? (
                  <Select
                    value={values[definition.key] || definition.fallback}
                    onValueChange={(value) => setValues((prev) => ({ ...prev, [definition.key]: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(definition.options || []).map((option) => (
                        <SelectItem key={option} value={option}>
                          {definition.optionLabels?.[option] || option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    type={definition.type === "number" ? "number" : "text"}
                    value={values[definition.key] ?? ""}
                    onChange={(event) =>
                      setValues((prev) => ({ ...prev, [definition.key]: event.target.value }))
                    }
                  />
                )}
                <p className="text-[11px] text-muted-foreground">ключ: {definition.key}</p>
              </div>
            ))}
          </div>
        </div>
      ))}

      <p className="text-xs text-muted-foreground">
        Изменения применяются к публичному сайту и серверному поиску сразу после сохранения.
      </p>
    </div>
  );
}