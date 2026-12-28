"use client";

import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, Copy, GripVertical, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import {
  CHOICE_FIELD_TYPES,
  type FieldType,
  type FormFieldDef,
} from "@/types/form";
import { describeRule } from "@/lib/describe-logic";
import { generateFieldId } from "@/lib/slug";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AutoGrowTextarea } from "./auto-grow-textarea";

interface FieldCardProps {
  field: FormFieldDef;
  selected: boolean;
  /** Which page starts here, for a page break. */
  page: number;
  /** Opens the editor where it is not already beside the sheet. */
  onEdit?: () => void;
}

/** One question on the sheet. Its words are edited in place. */
export function FieldCard({ field, selected, page, onEdit }: FieldCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: field.id });

  const fields = useBuilderStore((s) => s.fields);
  const selectField = useBuilderStore((s) => s.selectField);
  const updateField = useBuilderStore((s) => s.updateField);
  const duplicateField = useBuilderStore((s) => s.duplicateField);
  const deleteField = useBuilderStore((s) => s.deleteField);

  const isLayout = field.type === "section_heading" || field.type === "page_break";
  const isChoice = (CHOICE_FIELD_TYPES as FieldType[]).includes(field.type);
  const select = () => {
    if (!selected) selectField(field.id);
  };

  return (
    <div
      ref={setNodeRef}
      data-field={field.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onMouseDown={select}
      onFocus={select}
      className={cn(
        "group relative rounded-field px-3 py-3 ring-inset sm:px-4",
        selected ? "bg-primary/5 ring-2 ring-primary-text" : "hover:bg-hover",
        isDragging && "z-1 opacity-60",
      )}
    >
      <div
        className={cn(
          "absolute -top-3.5 right-2 z-2 flex rounded-full bg-raised p-0.5 shadow-[0_0_0_1px_var(--ui-edge)] transition-opacity",
          selected
            ? "pointer-coarse:-top-9"
            : "opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:bg-transparent pointer-coarse:text-muted pointer-coarse:opacity-100 pointer-coarse:shadow-none",
        )}
      >
        <Button
          size="xs"
          icon
          variant="ghost"
          className="cursor-grab touch-none active:cursor-grabbing"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
        >
          <GripVertical />
        </Button>
        {selected && (
          <>
            {onEdit && (
              <Button size="xs" icon variant="ghost" className="lg:hidden" aria-label="Edit question" onClick={onEdit}>
                <Pencil />
              </Button>
            )}
            <Button size="xs" icon variant="ghost" aria-label="Duplicate question" onClick={() => duplicateField(field.id)}>
              <Copy />
            </Button>
            <Button size="xs" icon variant="ghost-danger" aria-label="Delete question" onClick={() => deleteField(field.id)}>
              <Trash2 />
            </Button>
          </>
        )}
      </div>

      {field.type === "page_break" ? (
        <div className="divider text-sm text-muted">Page {page}</div>
      ) : (
        <>
          <div className="flex items-start gap-1">
            <AutoGrowTextarea
              value={field.label}
              onChange={(v) => updateField(field.id, { label: v || "Untitled question" })}
              placeholder="Question"
              aria-label="Question"
              className={cn(
                "bare",
                field.type === "section_heading" ? "display text-2xl" : "font-medium",
              )}
            />
            {field.required && (
              <span className="text-danger-text" title="Must be answered">
                *
              </span>
            )}
          </div>
          {!isLayout && (
            <>
              {field.description && (
                <p className="mt-0.5 text-sm wrap-anywhere text-muted">{field.description}</p>
              )}
              <div className="mt-2.5">
                {isChoice ? <InlineChoiceOptions field={field} /> : <PrintedAnswer field={field} />}
              </div>
            </>
          )}
        </>
      )}
      {field.logic.map((rule) => (
        <p key={rule.id} className="mt-2 text-xs wrap-anywhere text-accent-text">
          {describeRule(rule, fields)}
        </p>
      ))}
    </div>
  );
}

function InlineChoiceOptions({ field }: { field: FormFieldDef }) {
  const updateField = useBuilderStore((s) => s.updateField);
  const options = field.config.options ?? [];
  const update = (next: typeof options) =>
    updateField(field.id, { config: { ...field.config, options: next } });

  return (
    <div className="grid gap-0.5">
      {options.map((opt, idx) => (
        <div key={opt.id} className="flex min-h-8 items-center gap-2.5">
          {field.type === "dropdown" ? (
            <span className="w-4 text-center text-xs text-muted tabular-nums" aria-hidden>
              {idx + 1}
            </span>
          ) : (
            <span
              className={cn(
                "size-4 shrink-0 bg-raised ring-[1.5px] ring-edge ring-inset",
                field.type === "single_choice" ? "rounded-full" : "rounded-sm",
              )}
              aria-hidden
            />
          )}
          <input
            value={opt.label}
            aria-label={`Option ${idx + 1}`}
            onChange={(e) => update(renameOption(options, idx, e.target.value))}
            className="bare border-b border-transparent py-1 text-sm focus:border-primary-text"
          />
          <Button
            size="xs"
            icon
            variant="ghost-danger"
            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
            onClick={() => update(options.filter((_, i) => i !== idx))}
            aria-label="Remove option"
          >
            <X />
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="ghost"
        className="-ml-2.5 justify-self-start text-primary-text"
        onClick={() => update([...options, newOption(options.length + 1)])}
      >
        <Plus />
        Add option
      </Button>
    </div>
  );
}

type Options = NonNullable<FormFieldDef["config"]["options"]>;

const newOption = (n: number): Options[number] => ({
  id: generateFieldId(),
  label: `Option ${n}`,
  value: `option_${n}`,
});

/** The stored value follows the label. */
function renameOption(options: Options, index: number, label: string): Options {
  const value = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 64);
  return options.with(index, {
    ...options[index],
    label,
    value: value || `option_${index + 1}`,
  });
}

/** Shows what people will answer with. It cannot be filled in here. */
function PrintedAnswer({ field }: { field: FormFieldDef }) {
  const box = "flex items-center rounded-lg bg-raised px-3 text-sm text-muted ring-1 ring-edge ring-inset";
  switch (field.type) {
    case "rating":
      return (
        <div className="flex flex-wrap gap-1.5 text-edge" aria-hidden>
          {Array.from({ length: field.config.maxRating ?? 5 }, (_, i) => (
            <Star key={i} className="size-5.5" fill="currentColor" strokeWidth={0} />
          ))}
        </div>
      );
    case "nps":
      return (
        <div className="flex flex-wrap gap-1" aria-hidden>
          {Array.from({ length: 11 }, (_, i) => (
            <span
              key={i}
              className="grid size-7 place-items-center rounded-full bg-raised text-xs text-muted tabular-nums ring-1 ring-edge ring-inset"
            >
              {i}
            </span>
          ))}
        </div>
      );
    case "file_upload":
      return (
        <div className="rounded-lg border border-dashed border-edge px-4 py-4 text-center text-sm text-muted">
          Add file
        </div>
      );
    case "long_text":
      return <div className={cn(box, "h-18 items-start! pt-2")}>{field.placeholder}</div>;
    case "date":
      return (
        <div className={cn(box, "h-9 justify-between")}>
          Month, day, year <ChevronDown className="size-4" aria-hidden />
        </div>
      );
    default:
      return <div className={cn(box, "h-9")}>{field.placeholder}</div>;
  }
}
