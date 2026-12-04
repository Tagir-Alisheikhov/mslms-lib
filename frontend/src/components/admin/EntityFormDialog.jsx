import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

function emptyValue(field, initial) {
  const value = initial?.[field.name];
  if (field.type === "tags") return Array.isArray(value) ? value.join(", ") : value || "";
  if (field.type === "switch") return Boolean(value);
  if (field.type === "multiselect") return Array.isArray(value) ? value : [];
  return value ?? "";
}

export function EntityFormDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initial,
  onSubmit,
  submitting,
  submitLabel = "Сохранить",
}) {
  const [values, setValues] = useState({});

  useEffect(() => {
    if (!open) return;
    const next = {};
    fields.forEach((field) => {
      next[field.name] = emptyValue(field, initial);
    });
    setValues(next);
  }, [open, initial, fields]);

  const set = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const submit = (event) => {
    event.preventDefault();
    const payload = { ...values };
    fields.forEach((field) => {
      if (field.type === "tags") {
        payload[field.name] = String(values[field.name] || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      }
      if (field.type === "number") {
        payload[field.name] = values[field.name] === "" ? null : Number(values[field.name]);
      }
    });
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => {
              const id = `field-${field.name}`;
              const wide = field.span === 2 || field.type === "textarea" || field.type === "multiselect";
              return (
                <div key={field.name} className={cn("space-y-1.5", wide && "sm:col-span-2")}>
                  <Label htmlFor={id} className="text-xs text-muted-foreground">
                    {field.label}
                    {field.required ? " *" : ""}
                  </Label>
                  {field.type === "textarea" && (
                    <Textarea
                      id={id}
                      value={values[field.name] || ""}
                      onChange={(event) => set(field.name, event.target.value)}
                      rows={field.rows || 4}
                      placeholder={field.placeholder}
                    />
                  )}
                  {field.type === "select" && (
                    <Select value={values[field.name] || ""} onValueChange={(value) => set(field.name, value)}>
                      <SelectTrigger id={id}>
                        <SelectValue placeholder={field.placeholder || "Выберите"} />
                      </SelectTrigger>
                      <SelectContent>
                        {(field.options || []).map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {field.type === "switch" && (
                    <div className="flex h-9 items-center">
                      <Switch
                        id={id}
                        checked={Boolean(values[field.name])}
                        onCheckedChange={(checked) => set(field.name, checked)}
                      />
                    </div>
                  )}
                  {field.type === "multiselect" && (
                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-input p-2">
                      {(field.options || []).length ? (
                        (field.options || []).map((option) => {
                          const selected = (values[field.name] || []).includes(option.value);
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() =>
                                set(
                                  field.name,
                                  selected
                                    ? values[field.name].filter((item) => item !== option.value)
                                    : [...(values[field.name] || []), option.value],
                                )
                              }
                              className={cn(
                                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                                selected
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background text-muted-foreground hover:border-primary/40",
                              )}
                            >
                              {option.label}
                            </button>
                          );
                        })
                      ) : (
                        <span className="px-1 text-xs text-muted-foreground">Нет доступных значений</span>
                      )}
                    </div>
                  )}
                  {["text", "number", "tags"].includes(field.type) && (
                    <Input
                      id={id}
                      type={field.type === "number" ? "number" : "text"}
                      value={values[field.name] ?? ""}
                      onChange={(event) => set(field.name, event.target.value)}
                      placeholder={field.placeholder}
                    />
                  )}
                  {field.hint && <p className="text-[11px] text-muted-foreground">{field.hint}</p>}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Сохранение…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}