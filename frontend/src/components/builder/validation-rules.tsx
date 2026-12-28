"use client";

import { useBuilderStore } from "@/stores/use-builder-store";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  CHOICE_FIELD_TYPES,
  type FieldType,
  type FormFieldDef,
} from "@/types/form";

type Validation = FormFieldDef["validation"];

const TEXT_TYPES: FieldType[] = ["short_text", "long_text", "email", "phone"];

/** What an answer has to look like. */
export function ValidationRules({ field }: { field: FormFieldDef }) {
  const updateField = useBuilderStore((s) => s.updateField);
  const update = (patch: Partial<Validation>) =>
    updateField(field.id, { validation: { ...field.validation, ...patch } });

  const number = (
    label: string,
    key: "min" | "max" | "minLength" | "maxLength",
    min?: number,
  ) => (
    <Field label={label}>
      <Input
        type="number"
        min={min}
        value={field.validation[key] ?? ""}
        onChange={(e) =>
          update({
            [key]: e.target.value ? Number(e.target.value) : undefined,
          })
        }
      />
    </Field>
  );

  return (
    <div className="grid gap-4">
      {TEXT_TYPES.includes(field.type) && (
        <div className="grid grid-cols-2 gap-3">
          {number("Min length", "minLength", 0)}
          {number("Max length", "maxLength", 1)}
        </div>
      )}
      {TEXT_TYPES.includes(field.type) && (
        <Field label="Pattern (regex)">
          <Input
            className="font-mono"
            placeholder="^[A-Z]+$"
            value={field.validation.pattern ?? ""}
            onChange={(e) => update({ pattern: e.target.value || undefined })}
          />
        </Field>
      )}
      {field.type === "number" && (
        <div className="grid grid-cols-2 gap-3">
          {number("Min value", "min")}
          {number("Max value", "max")}
        </div>
      )}
      {(CHOICE_FIELD_TYPES as FieldType[]).includes(field.type) && (
        <p className="text-sm text-muted">
          Its options are edited on the sheet.
        </p>
      )}
      <Field label="Message when it is wrong">
        <Input
          placeholder="Please answer this correctly"
          value={field.validation.customMessage ?? ""}
          onChange={(e) =>
            update({ customMessage: e.target.value || undefined })
          }
        />
      </Field>
    </div>
  );
}
