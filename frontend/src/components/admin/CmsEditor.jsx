import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { BLOCK_TYPES } from "@/components/cms/Blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const CONFIG_FIELDS = [
  { name: "title", label: "Заголовок", type: "text" },
  { name: "subtitle", label: "Подзаголовок", type: "text" },
  { name: "text", label: "Текст", type: "textarea" },
  { name: "source", label: "Источник / подпись", type: "text" },
  { name: "limit", label: "Сколько элементов", type: "number" },
  { name: "cta_label", label: "Текст кнопки", type: "text" },
  { name: "cta_url", label: "Ссылка кнопки", type: "text" },
];

const uid = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`);

export function CmsEditor({ sections, onChange }) {
  const [collapsed, setCollapsed] = useState({});

  const update = (next) => onChange(next);

  const patchSection = (sectionId, patch) =>
    update(sections.map((section) => (section.id === sectionId ? { ...section, ...patch } : section)));

  const moveSection = (index, delta) => {
    const next = [...sections];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    update(next.map((section, i) => ({ ...section, sort_order: i })));
  };

  const addSection = () =>
    update([
      ...sections,
      { id: uid(), title: "Новая секция", is_enabled: true, sort_order: sections.length, blocks: [] },
    ]);

  const patchBlock = (sectionId, blockId, patch) =>
    update(
      sections.map((section) =>
        section.id === sectionId
          ? { ...section, blocks: section.blocks.map((block) => (block.id === blockId ? { ...block, ...patch } : block)) }
          : section,
      ),
    );

  const moveBlock = (sectionId, index, delta) => {
    update(
      sections.map((section) => {
        if (section.id !== sectionId) return section;
        const blocks = [...section.blocks];
        const target = index + delta;
        if (target < 0 || target >= blocks.length) return section;
        [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
        return { ...section, blocks: blocks.map((block, i) => ({ ...block, sort_order: i })) };
      }),
    );
  };

  const addBlock = (sectionId, type) =>
    update(
      sections.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              blocks: [
                ...section.blocks,
                {
                  id: uid(),
                  block_type: type,
                  is_enabled: true,
                  sort_order: section.blocks.length,
                  configuration: { title: BLOCK_TYPES.find((item) => item.type === type)?.label || "", limit: 6 },
                },
              ],
            }
          : section,
      ),
    );

  const removeBlock = (sectionId, blockId) =>
    update(
      sections.map((section) =>
        section.id === sectionId
          ? { ...section, blocks: section.blocks.filter((block) => block.id !== blockId) }
          : section,
      ),
    );

  const removeSection = (sectionId) => update(sections.filter((section) => section.id !== sectionId));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Секции и блоки</h3>
        <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={addSection}>
          <Plus className="me-2 h-3.5 w-3.5" /> Секция
        </Button>
      </div>

      {!sections.length && (
        <p className="rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-6 text-center text-xs text-muted-foreground">
          Добавьте секцию, затем разместите в ней блоки — так строится страница.
        </p>
      )}

      {sections.map((section, sectionIndex) => {
        const isCollapsed = collapsed[section.id];
        return (
          <div key={section.id} className="rounded-xl border border-border/70 bg-background">
            <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2">
              <Input
                value={section.title || ""}
                onChange={(event) => patchSection(section.id, { title: event.target.value })}
                className="h-8 max-w-xs text-sm"
                placeholder="Название секции"
              />
              <div className="ms-auto flex items-center gap-1">
                <Switch
                  checked={section.is_enabled !== false}
                  onCheckedChange={(checked) => patchSection(section.id, { is_enabled: checked })}
                />
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveSection(sectionIndex, -1)}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveSection(sectionIndex, 1)}>
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setCollapsed((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
                >
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? "-rotate-90" : ""}`} />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeSection(section.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>

            {!isCollapsed && (
              <div className="space-y-3 p-3">
                {(section.blocks || []).map((block, blockIndex) => (
                  <div key={block.id} className="rounded-lg border border-border/60 bg-secondary/20 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-primary">
                        {BLOCK_TYPES.find((item) => item.type === block.block_type)?.label || block.block_type}
                      </span>
                      <div className="ms-auto flex items-center gap-1">
                        <Switch
                          checked={block.is_enabled !== false}
                          onCheckedChange={(checked) => patchBlock(section.id, block.id, { is_enabled: checked })}
                        />
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveBlock(section.id, blockIndex, -1)}>
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveBlock(section.id, blockIndex, 1)}>
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeBlock(section.id, block.id)}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {CONFIG_FIELDS.filter((field) => field.type !== "textarea").map((field) => (
                        <div key={field.name} className="space-y-1">
                          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{field.label}</Label>
                          <Input
                            type={field.type === "number" ? "number" : "text"}
                            value={block.configuration?.[field.name] ?? ""}
                            onChange={(event) =>
                              patchBlock(section.id, block.id, {
                                configuration: {
                                  ...block.configuration,
                                  [field.name]:
                                    field.type === "number"
                                      ? event.target.value === ""
                                        ? ""
                                        : Number(event.target.value)
                                      : event.target.value,
                                },
                              })
                            }
                            className="h-8 text-sm"
                          />
                        </div>
                      ))}
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Текст</Label>
                        <Textarea
                          value={block.configuration?.text ?? ""}
                          onChange={(event) =>
                            patchBlock(section.id, block.id, {
                              configuration: { ...block.configuration, text: event.target.value },
                            })
                          }
                          rows={2}
                          className="text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-2">
                  <Select onValueChange={(value) => addBlock(section.id, value)}>
                    <SelectTrigger className="h-8 w-56 text-xs">
                      <SelectValue placeholder="Добавить блок…" />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOCK_TYPES.map((type) => (
                        <SelectItem key={type.type} value={type.type}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}