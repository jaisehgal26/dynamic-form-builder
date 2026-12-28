"use client";

import * as React from "react";
import { MousePointerClick, Plus, Trash2 } from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import {
  CHOICE_FIELD_TYPES,
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  type FieldType,
} from "@/types/form";
import { createDefaultField } from "@/lib/form-helpers";
import { generateFieldId } from "@/lib/slug";
import { LogicEditor } from "./logic-editor";
import { ValidationRules } from "./validation-rules";

type PanelTab = "general" | "validation" | "logic";

const TYPE_OPTIONS = FIELD_TYPES.map((type) => ({
  value: type,
  label: FIELD_TYPE_LABELS[type],
}));

/** Everything about the chosen question. `start` is the tab it opens on. */
export function FieldEditorPanel({ start = "general" }: { start?: PanelTab }) {
  const fields = useBuilderStore((s) => s.fields);
  const selectedFieldId = useBuilderStore((s) => s.selectedFieldId);
  const updateField = useBuilderStore((s) => s.updateField);
  const settings = useBuilderStore((s) => s.settings);
  const [chosenTab, setTab] = React.useState<PanelTab>(start);

  const field = fields.find((f) => f.id === selectedFieldId);

  if (!field) {
    return (
      <EmptyState
        className="h-full px-4!"
        icon={MousePointerClick}
        title="Pick a question"
        description="Press one, and everything about it is here: its words, its checks and its rules."
      />
    );
  }

  const isInput =
    field.type !== "section_heading" && field.type !== "page_break";
  const isChoice = (CHOICE_FIELD_TYPES as FieldType[]).includes(field.type);
  // Page breaks decide the pages. Without any, each question can be given one.
  const hasBreaks = fields.some((f) => f.type === "page_break");
  const maxStep = Math.max(1, ...fields.map((f) => f.step));
  const tab = chosenTab === "validation" && !isInput ? "general" : chosenTab;

  const handleTypeChange = (type: FieldType) => {
    const defaults = createDefaultField(type, field.position, field.step);
    updateField(field.id, {
      type,
      config: defaults.config,
      placeholder: defaults.placeholder,
      validation: defaults.validation,
      label: field.label || defaults.label,
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="grid gap-3 border-b border-line p-4">
        <h2 className="display truncate text-2xl leading-snug">
          {field.type === "page_break"
            ? "New page"
            : field.label || "Untitled question"}
        </h2>
        <Tabs
          size="sm"
          label="Field settings"
          value={tab}
          onValueChange={setTab}
          tabs={[
            { value: "general", label: "Question" },
            { value: "validation", label: "Checks", disabled: !isInput },
            { value: "logic", label: "Rules" },
          ]}
        />
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {tab === "general" && (
          <div className="grid gap-4">
            {field.type === "page_break" ? (
              <p className="text-sm text-muted">
                Everything under this line is on the next page. Drag it to
                change where the page ends.
              </p>
            ) : (
              <Field label={isInput ? "Question" : "Heading"}>
                <Textarea
                  rows={2}
                  value={field.label}
                  onChange={(e) =>
                    updateField(field.id, { label: e.target.value })
                  }
                />
              </Field>
            )}
            {isInput && (
              <>
                <Field label="Kind">
                  <Select
                    aria-label="Question type"
                    value={field.type}
                    options={TYPE_OPTIONS}
                    onValueChange={handleTypeChange}
                  />
                </Field>
                <Field label="Description">
                  <Textarea
                    rows={2}
                    value={field.description ?? ""}
                    onChange={(e) =>
                      updateField(field.id, { description: e.target.value })
                    }
                  />
                </Field>
                <Field label="Placeholder">
                  <Input
                    value={field.placeholder ?? ""}
                    onChange={(e) =>
                      updateField(field.id, { placeholder: e.target.value })
                    }
                  />
                </Field>
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
                  Must be answered
                  <Switch
                    aria-label="Required"
                    checked={field.required}
                    onCheckedChange={(required) =>
                      updateField(field.id, { required })
                    }
                  />
                </label>
              </>
            )}

            {settings.multiStep && !hasBreaks && (
              <Field label="Page">
                <Select
                  value={String(field.step)}
                  options={Array.from({ length: maxStep + 1 }, (_, i) => ({
                    value: String(i + 1),
                    label: `Page ${i + 1}`,
                  }))}
                  onValueChange={(v) =>
                    updateField(field.id, { step: Number(v) })
                  }
                />
              </Field>
            )}

            {isChoice && (
              <ChoiceOptionsEditor
                fieldId={field.id}
                options={field.config.options ?? []}
              />
            )}

            {field.type === "rating" && (
              <Field label="Stars">
                <Select
                  value={String(field.config.maxRating ?? 5)}
                  options={[3, 5, 7, 10].map((n) => ({
                    value: String(n),
                    label: `${n} stars`,
                  }))}
                  onValueChange={(v) =>
                    updateField(field.id, {
                      config: { ...field.config, maxRating: Number(v) },
                    })
                  }
                />
              </Field>
            )}

            {field.type === "section_heading" && (
              <Field label="Size">
                <Select
                  value={field.config.headingLevel ?? "h2"}
                  options={[
                    { value: "h1", label: "Large" },
                    { value: "h2", label: "Medium" },
                    { value: "h3", label: "Small" },
                  ]}
                  onValueChange={(headingLevel) =>
                    updateField(field.id, {
                      config: { ...field.config, headingLevel },
                    })
                  }
                />
              </Field>
            )}
          </div>
        )}
        {tab === "validation" && <ValidationRules field={field} />}
        {tab === "logic" && <LogicEditor field={field} />}
      </div>
    </div>
  );
}

function ChoiceOptionsEditor({
  fieldId,
  options,
}: {
  fieldId: string;
  options: { id: string; label: string; value: string }[];
}) {
  const updateField = useBuilderStore((s) => s.updateField);
  const fields = useBuilderStore((s) => s.fields);
  const field = fields.find((f) => f.id === fieldId);
  if (!field) return null;

  const update = (
    next: { id: string; label: string; value: string }[],
  ) => {
    updateField(fieldId, {
      config: { ...field.config, options: next },
    });
  };

  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">Options</legend>
      {options.map((opt, idx) => (
        <div key={opt.id} className="flex items-center gap-1">
          <Input
            size="sm"
            value={opt.label}
            aria-label={`Option ${idx + 1}`}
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
          />
          <Button
            size="sm"
            icon
            variant="ghost-danger"
            onClick={() => update(options.filter((_, i) => i !== idx))}
            aria-label="Remove option"
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-start"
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
        <Plus />
        Add option
      </Button>
    </fieldset>
  );
}
