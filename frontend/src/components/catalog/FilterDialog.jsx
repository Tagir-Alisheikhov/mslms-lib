import { useEffect, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const LANGS = [
  { code: undefined, label: "Все языки" },
  { code: "ar", label: "العربية" },
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
];

const EMPTY = { category: undefined, lang: undefined, author: undefined, work: undefined };

function matches(haystack, query) {
  return String(haystack || "").toLowerCase().includes(query.trim().toLowerCase());
}

/**
 * Catalog filters in one dialog: language, branch, author and a single work.
 * The author and work lists open on demand so a large catalog stays scannable.
 */
export function FilterDialog({ open, onOpenChange, value, categories, authors, works, onApply }) {
  const [draft, setDraft] = useState(value || EMPTY);
  const [showAuthors, setShowAuthors] = useState(false);
  const [showWorks, setShowWorks] = useState(false);
  const [authorQuery, setAuthorQuery] = useState("");
  const [workQuery, setWorkQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    setDraft(value || EMPTY);
    setShowAuthors(false);
    setShowWorks(false);
    setAuthorQuery("");
    setWorkQuery("");
  }, [open]);

  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));

  const visibleAuthors = authors.filter(
    (author) => matches(author.name, authorQuery) || matches(author.original_name, authorQuery),
  );
  const visibleWorks = works.filter((work) => matches(work.title, workQuery) || matches(work.original_title, workQuery));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-2xl">
        <DialogTitle className="text-lg font-semibold">Фильтры</DialogTitle>

        <div className="space-y-6">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Язык</p>
            <div className="flex flex-wrap gap-2">
              {LANGS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => set({ lang: item.code })}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs transition-colors",
                    draft.lang === item.code
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {categories.length ? (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Раздел</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => set({ category: undefined })}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs transition-colors",
                    !draft.category
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  Все
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => set({ category: category.id })}
                    className={cn(
                      "rounded-full border px-3 py-1.5 font-arabic text-xs transition-colors",
                      draft.category === category.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <Picker
            label="Автор"
            selected={authors.find((author) => author.id === draft.author)?.name}
            expanded={showAuthors}
            onToggle={() => setShowAuthors((current) => !current)}
            onClear={() => set({ author: undefined })}
          >
            <PickerSearch value={authorQuery} onChange={setAuthorQuery} placeholder="Найти автора" />
            <div className="max-h-56 overflow-y-auto rounded-xl border border-border/70">
              {visibleAuthors.length ? (
                visibleAuthors.map((author) => (
                  <PickerOption
                    key={author.id}
                    selected={draft.author === author.id}
                    onClick={() => {
                      set({ author: author.id });
                      setShowAuthors(false);
                    }}
                    label={author.name}
                    hint={author.original_name}
                    arabic
                  />
                ))
              ) : (
                <p className="px-3 py-4 text-center text-xs text-muted-foreground">Ничего не найдено</p>
              )}
            </div>
          </Picker>

          <Picker
            label="Произведение"
            selected={works.find((work) => work.id === draft.work)?.title}
            expanded={showWorks}
            onToggle={() => setShowWorks((current) => !current)}
            onClear={() => set({ work: undefined })}
          >
            <PickerSearch value={workQuery} onChange={setWorkQuery} placeholder="Найти произведение" />
            <div className="max-h-56 overflow-y-auto rounded-xl border border-border/70">
              {visibleWorks.length ? (
                visibleWorks.map((work) => (
                  <PickerOption
                    key={work.id}
                    selected={draft.work === work.id}
                    onClick={() => {
                      set({ work: work.id });
                      setShowWorks(false);
                    }}
                    label={work.title}
                    hint={work.author_names?.[0]}
                    arabic
                  />
                ))
              ) : (
                <p className="px-3 py-4 text-center text-xs text-muted-foreground">Ничего не найдено</p>
              )}
            </div>
          </Picker>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
          <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={() => setDraft(EMPTY)}>
            Очистить
          </Button>
          <Button
            className="rounded-full"
            onClick={() => {
              onApply(draft);
              onOpenChange(false);
            }}
          >
            Показать
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Picker({ label, selected, expanded, onToggle, onClear, children }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
        {selected ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            <X className="h-3 w-3" /> Сбросить
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="mt-2 flex w-full items-center justify-between gap-2 rounded-xl border border-border/70 bg-secondary/40 px-3 py-2.5 text-start text-sm"
      >
        <span className={cn("truncate", selected ? "text-foreground" : "text-muted-foreground")}>
          {selected || "Не выбрано"}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} />
      </button>
      {expanded ? <div className="mt-2 space-y-2">{children}</div> : null}
    </div>
  );
}

function PickerSearch({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-9 rounded-lg ps-8 text-sm"
      />
    </div>
  );
}

function PickerOption({ selected, onClick, label, hint, arabic }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start text-sm transition-colors hover:bg-secondary/60",
        selected && "bg-secondary/80",
      )}
    >
      <span className="min-w-0">
        <span className={cn("block truncate", arabic && "font-arabic")} dir={arabic ? "rtl" : undefined}>
          {label}
        </span>
        {hint ? <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{hint}</span> : null}
      </span>
      {selected ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
    </button>
  );
}