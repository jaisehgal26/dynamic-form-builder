"use client";

import { useBuilderStore } from "@/stores/use-builder-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CHOICE_FIELD_TYPES, type FieldType } from "@/types/form";
import { LogicEditor } from "./logic-editor";

export function FieldAdvancedPanel({
  fieldId,
  tab,
}: {
  fieldId: string;
  tab: "logic" | "rules";
}) {
  const fields = useBuilderStore((s) => s.fields);
  const updateField = useBuilderStore((s) => s.updateField);
  const field = fields.find((f) => f.id === fieldId);

  if (!field) return null;

  const isInput =
    field.type !== "section_heading" && field.type !== "page_break";
  const isChoice = (CHOICE_FIELD_TYPES as FieldType[]).includes(field.type);

  if (tab === "logic") {
    return (
      <div className="border-t border-border/60 bg-muted/30 px-6 py-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Conditional logic
        </p>
        <LogicEditor field={field} />
      </div>
    );
  }

  if (!isInput) return null;

  return (
    <div className="space-y-4 border-t border-border/60 bg-muted/30 px-6 py-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Validation rules
      </p>

      {(field.type === "short_text" ||
        field.type === "long_text" ||
        field.type === "email" ||
        field.type === "phone") && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Min length</Label>
            <Input
              type="number"
              min={0}
              value={field.validation.minLength ?? ""}
              onChange={(e) =>
                updateField(field.id, {
                  validation: {
                    ...field.validation,
                    minLength: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  },
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Max length</Label>
            <Input
              type="number"
              min={1}
              value={field.validation.maxLength ?? ""}
              onChange={(e) =>
                updateField(field.id, {
                  validation: {
                    ...field.validation,
                    maxLength: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  },
                })
              }
            />
          </div>
        </div>
      )}

      {field.type === "number" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Min value</Label>
            <Input
              type="number"
              value={field.validation.min ?? ""}
              onChange={(e) =>
                updateField(field.id, {
                  validation: {
                    ...field.validation,
                    min: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Max value</Label>
            <Input
              type="number"
              value={field.validation.max ?? ""}
              onChange={(e) =>
                updateField(field.id, {
                  validation: {
                    ...field.validation,
                    max: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
            />
          </div>
        </div>
      )}

      {isChoice && (
        <p className="text-xs text-muted-foreground">
          Edit options directly on the question card above.
        </p>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs">Custom error message</Label>
        <Input
          placeholder="Please answer this correctly"
          value={field.validation.customMessage ?? ""}
          onChange={(e) =>
            updateField(field.id, {
              validation: {
                ...field.validation,
                customMessage: e.target.value || undefined,
              },
            })
          }
        />
      </div>
    </div>
  );
}
