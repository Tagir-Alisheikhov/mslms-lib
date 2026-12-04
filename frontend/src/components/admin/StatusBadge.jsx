import { cn } from "@/lib/utils";

const STYLES = {
  published: "border-primary/25 bg-primary/10 text-primary",
  ready: "border-primary/25 bg-primary/10 text-primary",
  draft: "border-border bg-secondary text-muted-foreground",
  pending: "border-border bg-secondary text-muted-foreground",
  quarantined: "border-accent/40 bg-accent/15 text-foreground",
  processing: "border-accent/40 bg-accent/15 text-foreground",
  archived: "border-border bg-muted text-muted-foreground",
  failed: "border-destructive/30 bg-destructive/10 text-destructive",
};

const LABELS = {
  published: "опубликовано",
  draft: "черновик",
  archived: "архив",
  ready: "готов",
  pending: "ожидает",
  quarantined: "карантин",
  processing: "обработка",
  failed: "ошибка",
};

export function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        STYLES[status] || "border-border bg-secondary text-muted-foreground",
      )}
    >
      {LABELS[status] || status}
    </span>
  );
}