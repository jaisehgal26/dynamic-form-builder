import type { FormFieldDef, LogicRule } from "@/types/form";

const CONDITIONS: Record<LogicRule["operator"], string> = {
  equals: "is",
  not_equals: "is not",
  contains: "contains",
  not_contains: "does not contain",
  is_empty: "is empty",
  is_not_empty: "is answered",
  greater_than: "is more than",
  less_than: "is less than",
};

/** "Shown", "Jumps to page 2": what the rule does to its question or to the form. */
export function describeEffect(rule: LogicRule): string {
  switch (rule.action) {
    case "show":
      return "Shown";
    case "hide":
      return "Hidden";
    case "go_to_step":
      return `Jumps to page ${rule.targetStep ?? "…"}`;
    case "end_form":
      return "Ends the form";
  }
}

/** "“How was your visit?” is less than 4". Choices are named by their label. */
export function describeCondition(rule: LogicRule, fields: FormFieldDef[]): string {
  const source = fields.find((f) => f.id === rule.sourceFieldId);
  const name = source ? `“${source.label || "Untitled"}”` : "a removed question";
  const condition = CONDITIONS[rule.operator];
  if (rule.operator === "is_empty" || rule.operator === "is_not_empty") {
    return `${name} ${condition}`;
  }
  const option = source?.config.options?.find((o) => o.value === rule.value);
  return `${name} ${condition} ${option?.label ?? (String(rule.value ?? "") || "…")}`;
}

export function describeRule(rule: LogicRule, fields: FormFieldDef[]): string {
  return `${describeEffect(rule)} when ${describeCondition(rule, fields)}`;
}
