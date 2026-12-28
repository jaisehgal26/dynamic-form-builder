"use client";

import { Plus, Trash2 } from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { FormFieldDef, LogicOperator } from "@/types/form";
import { generateFieldId } from "@/lib/slug";

type LogicAction = FormFieldDef["logic"][number]["action"];

const OPERATORS: { value: LogicOperator; label: string; needsValue: boolean }[] = [
  { value: "equals", label: "equals", needsValue: true },
  { value: "not_equals", label: "does not equal", needsValue: true },
  { value: "contains", label: "contains", needsValue: true },
  { value: "not_contains", label: "does not contain", needsValue: true },
  { value: "is_empty", label: "is empty", needsValue: false },
  { value: "is_not_empty", label: "is not empty", needsValue: false },
  { value: "greater_than", label: "is greater than", needsValue: true },
  { value: "less_than", label: "is less than", needsValue: true },
];

export function LogicEditor({ field }: { field: FormFieldDef }) {
  const fields = useBuilderStore((s) => s.fields);
  const updateField = useBuilderStore((s) => s.updateField);
  const settings = useBuilderStore((s) => s.settings);

  const otherFields = fields.filter(
    (f) =>
      f.id !== field.id &&
      f.type !== "section_heading" &&
      f.type !== "page_break",
  );

  const addRule = () => {
    updateField(field.id, {
      logic: [
        ...field.logic,
        {
          id: generateFieldId(),
          sourceFieldId: otherFields[0]?.id ?? "",
          operator: "equals",
          value: "",
          action: "show",
        },
      ],
    });
  };

  const updateRule = (id: string, patch: Partial<(typeof field.logic)[number]>) => {
    updateField(field.id, {
      logic: field.logic.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const removeRule = (id: string) => {
    updateField(field.id, {
      logic: field.logic.filter((r) => r.id !== id),
    });
  };

  if (otherFields.length === 0) {
    return (
      <p className="text-sm text-muted">
        A rule looks at another question. Add one first.
      </p>
    );
  }

  const actions: { value: LogicAction; label: string }[] = [
    { value: "show", label: "show this question" },
    { value: "hide", label: "hide this question" },
    ...(settings.multiStep
      ? [{ value: "go_to_step" as const, label: "go to page" }]
      : []),
    { value: "end_form", label: "end the form" },
  ];

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted">
        Show or hide this question, or jump ahead, depending on an earlier
        answer.{field.logic.length === 0 && " No rules yet."}
      </p>
      {field.logic.map((rule) => {
        const op = OPERATORS.find((o) => o.value === rule.operator);
        return (
          <div key={rule.id} className="card gap-2 p-3">
            <div className="flex items-center justify-between pl-1 text-sm font-medium">
              If
              <Button
                size="xs"
                icon
                variant="ghost-danger"
                onClick={() => removeRule(rule.id)}
                aria-label="Remove rule"
              >
                <Trash2 />
              </Button>
            </div>
            <Select
              aria-label="Question"
              placeholder="Choose a question"
              value={rule.sourceFieldId}
              options={otherFields.map((f) => ({
                value: f.id,
                label: f.label || "Untitled",
              }))}
              onValueChange={(v) => updateRule(rule.id, { sourceFieldId: v })}
            />
            <Select
              aria-label="Condition"
              value={rule.operator}
              options={OPERATORS}
              onValueChange={(operator) => updateRule(rule.id, { operator })}
            />
            {op?.needsValue && (
              <RuleValue
                source={fields.find((f) => f.id === rule.sourceFieldId)}
                value={String(rule.value ?? "")}
                onValueChange={(value) => updateRule(rule.id, { value })}
              />
            )}
            <div className="mt-1 pl-1 text-sm font-medium">Then</div>
            <Select
              aria-label="Action"
              value={rule.action}
              options={actions}
              onValueChange={(action) => updateRule(rule.id, { action })}
            />
            {rule.action === "go_to_step" && (
              <Input
                type="number"
                min={1}
                aria-label="Page number"
                value={rule.targetStep ?? ""}
                onChange={(e) =>
                  updateRule(rule.id, {
                    targetStep: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  })
                }
                placeholder="Page number"
              />
            )}
          </div>
        );
      })}
      <Button size="sm" className="justify-self-start" onClick={addRule}>
        <Plus />
        Add rule
      </Button>
    </div>
  );
}

/** A choice question is compared with one of its options, and anything else with typed text. */
function RuleValue({
  source,
  value,
  onValueChange,
}: {
  source: FormFieldDef | undefined;
  value: string;
  onValueChange: (value: string) => void;
}) {
  const options = source?.config.options ?? [];
  if (options.length === 0) {
    return (
      <Input
        placeholder="Value"
        aria-label="Value"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
      />
    );
  }
  const known = options.some((o) => o.value === value);
  return (
    <Select
      aria-label="Value"
      placeholder="Choose an answer"
      value={value}
      options={
        known || !value ? options : [...options, { value, label: value }]
      }
      onValueChange={onValueChange}
    />
  );
}
