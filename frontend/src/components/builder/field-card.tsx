"use client";

import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Copy,
  GitBranch,
  GripHorizontal,
  MoreVertical,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import {
  CHOICE_FIELD_TYPES,
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  type FieldType,
  type FormFieldDef,
} from "@/types/form";
import { createDefaultField } from "@/lib/form-helpers";
import { generateFieldId } from "@/lib/slug";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FieldIcon } from "./field-icons";
import { FieldAdvancedPanel } from "./field-advanced-panel";
import { cn } from "@/lib/utils";

interface FieldCardProps {
  field: FormFieldDef;
  index: number;
  selected: boolean;
}

export function FieldCard({ field, index, selected }: FieldCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id });

  const selectField = useBuilderStore((s) => s.selectField);
  const updateField = useBuilderStore((s) => s.updateField);
  const duplicateField = useBuilderStore((s) => s.duplicateField);
  const deleteField = useBuilderStore((s) => s.deleteField);

  const [advancedTab, setAdvancedTab] = React.useState<"logic" | "rules" | null>(
    null,
  );

  React.useEffect(() => {
    if (!selected) setAdvancedTab(null);
  }, [selected]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isLayout =
    field.type === "section_heading" || field.type === "page_break";
  const isChoice = (CHOICE_FIELD_TYPES as FieldType[]).includes(field.type);

  const handleTypeChange = (type: FieldType) => {
    const defaults = createDefaultField(type, index, field.step);
    updateField(field.id, {
      type,
      config: defaults.config,
      placeholder: defaults.placeholder,
      validation: defaults.validation,
      label: field.label || defaults.label,
    });
  };

  const handleSelect = () => selectField(field.id);

  return (
    <div
      ref={setNodeRef}
      style={style}
      onMouseDown={handleSelect}
      className={cn(
        "group flex overflow-hidden rounded-lg border bg-card shadow-sm transition-all",
        selected
          ? "border-border/60 shadow-md"
          : "border-border/50 hover:border-border hover:shadow-md",
        isDragging && "opacity-60",
      )}
    >
      {/* Google Forms–style left accent when selected */}
      <div
        className={cn(
          "w-1.5 shrink-0 transition-colors",
          selected ? "bg-primary" : "bg-transparent",
        )}
        aria-hidden
      />

      <div className="relative min-w-0 flex-1 px-5 pb-4 pt-2 sm:px-6">
        <button
          type="button"
          className="absolute left-1/2 top-1.5 -translate-x-1/2 cursor-grab touch-none rounded p-1 text-muted-foreground/50 opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 active:cursor-grabbing"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          aria-label="Drag to reorder"
        >
          <GripHorizontal className="h-4 w-4" />
        </button>

        {!isLayout && (
          <div
            className="absolute right-4 top-3 w-[11rem]"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <Select value={field.type} onValueChange={handleTypeChange}>
              <SelectTrigger className="h-8 border-0 bg-muted/50 text-xs shadow-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FIELD_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    <span className="flex items-center gap-2">
                      <FieldIcon type={type} className="h-3.5 w-3.5" />
                      {FIELD_TYPE_LABELS[type]}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="pt-8">
          {field.type === "page_break" ? (
            <div className="flex items-center gap-3 py-4 text-sm text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>Page break — Step {field.step + 1}</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          ) : (
            <>
              <AutoGrowTextarea
                value={field.label}
                onChange={(v) =>
                  updateField(field.id, { label: v || "Untitled question" })
                }
                onFocus={handleSelect}
                placeholder="Question"
                className={cn(
                  "w-full resize-none border-0 border-b border-transparent bg-transparent p-0 pb-1 text-base font-normal outline-none placeholder:text-muted-foreground/50 focus:border-border",
                  field.type === "section_heading" && "text-xl font-medium",
                )}
              />
              {!isLayout && (
                <AutoGrowTextarea
                  value={field.description ?? ""}
                  onChange={(v) => updateField(field.id, { description: v })}
                  onFocus={handleSelect}
                  placeholder="Description (optional)"
                  className="mt-1 w-full resize-none border-0 bg-transparent p-0 text-sm text-muted-foreground outline-none placeholder:text-muted-foreground/50"
                />
              )}
              {!isLayout && (
                <div className="mt-4">
                  {isChoice ? (
                    <InlineChoiceOptions field={field} />
                  ) : (
                    <FieldPreviewControl field={field} />
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {selected && (
          <div
            className="mt-4 flex flex-wrap items-center justify-end gap-1 border-t border-border/60 pt-3"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => duplicateField(field.id)}
              aria-label="Duplicate question"
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => deleteField(field.id)}
              aria-label="Delete question"
              className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>

            {!isLayout && (
              <>
                <span className="mx-1 hidden h-5 w-px bg-border/70 sm:block" aria-hidden />

                <div className="flex items-center gap-2">
                  <Label
                    htmlFor={`required-${field.id}`}
                    className="text-sm font-normal text-muted-foreground"
                  >
                    Required
                  </Label>
                  <Switch
                    id={`required-${field.id}`}
                    checked={field.required}
                    onCheckedChange={(checked) =>
                      updateField(field.id, { required: !!checked })
                    }
                  />
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 text-muted-foreground"
                      aria-label="More options"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      className="gap-2"
                      onClick={() =>
                        setAdvancedTab((t) => (t === "logic" ? null : "logic"))
                      }
                    >
                      <GitBranch className="h-3.5 w-3.5" />
                      Logic
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="gap-2"
                      onClick={() =>
                        setAdvancedTab((t) => (t === "rules" ? null : "rules"))
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Rules
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        )}

        {selected && advancedTab && (
          <FieldAdvancedPanel fieldId={field.id} tab={advancedTab} />
        )}
      </div>
    </div>
  );
}

function InlineChoiceOptions({ field }: { field: FormFieldDef }) {
  const updateField = useBuilderStore((s) => s.updateField);
  const options = field.config.options ?? [];

  const update = (next: typeof options) => {
    updateField(field.id, {
      config: { ...field.config, options: next },
    });
  };

  return (
    <div className="space-y-2">
      {options.map((opt, idx) => (
        <div key={opt.id} className="flex items-center gap-2">
          <span
            className={cn(
              "h-4 w-4 shrink-0 border-2 border-muted-foreground/40",
              field.type === "single_choice" ? "rounded-full" : "rounded-sm",
            )}
          />
          <Input
            value={opt.label}
            onChange={(e) => {
              const next = [...options];
              next[idx] = {
                ...next[idx],
                label: e.target.value,
                value: e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "_")
                  .replace(/^_|_$/g, "")
                  .slice(0, 64) || `option_${idx + 1}`,
              };
              update(next);
            }}
            className="h-8 border-0 border-b border-transparent bg-transparent px-0 shadow-none focus-visible:border-border focus-visible:ring-0"
          />
          <Button
            size="icon-sm"
            variant="ghost"
            className="shrink-0 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
            onClick={() => update(options.filter((_, i) => i !== idx))}
            aria-label="Remove option"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
      <button
        type="button"
        className="flex items-center gap-2 text-sm text-primary hover:underline"
        onClick={() =>
          update([
            ...options,
            {
              id: generateFieldId(),
              label: `Option ${options.length + 1}`,
              value: `option_${options.length + 1}`,
            },
          ])
        }
      >
        <Plus className="h-3.5 w-3.5" />
        Add option
      </button>
    </div>
  );
}

function AutoGrowTextarea({
  value,
  onChange,
  onFocus,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      placeholder={placeholder}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.preventDefault();
      }}
      className={className}
    />
  );
}

function FieldPreviewControl({ field }: { field: FormFieldDef }) {
  switch (field.type) {
    case "long_text":
      return (
        <div className="border-b border-dashed border-border/60 pb-2 text-sm text-muted-foreground">
          {field.placeholder || "Long answer text"}
        </div>
      );
    case "rating": {
      const max = field.config.maxRating ?? 5;
      return (
        <div className="flex items-center gap-1">
          {Array.from({ length: max }).map((_, i) => (
            <span key={i} className="text-2xl text-muted-foreground/30">
              ★
            </span>
          ))}
        </div>
      );
    }
    case "nps":
      return (
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: 11 }).map((_, i) => (
            <span
              key={i}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border/60 text-xs text-muted-foreground"
            >
              {i}
            </span>
          ))}
        </div>
      );
    case "date":
      return (
        <div className="border-b border-dashed border-border/60 pb-2 text-sm text-muted-foreground">
          Month, day, year
        </div>
      );
    case "file_upload":
      return (
        <div className="rounded-md border border-dashed border-border/60 px-4 py-6 text-center text-sm text-muted-foreground">
          Add file
        </div>
      );
    default:
      return (
        <div className="border-b border-dashed border-border/60 pb-2 text-sm text-muted-foreground">
          {field.placeholder || "Short answer text"}
        </div>
      );
  }
}
