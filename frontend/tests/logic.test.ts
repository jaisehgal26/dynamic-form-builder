import { describe, expect, it } from "vitest";
import cases from "../../tests/logic-cases.json";
import {
  answersOnPath,
  evaluateLogic,
  isFieldVisible,
  nextStep,
} from "@/lib/form-helpers";
import type { FormFieldDef, LogicRule } from "@/types/form";

// The same cases run against the Python copy in backend/tests/test_api.py.

describe("logic rules", () => {
  it.each(cases.rules)("$name", (c) => {
    const rule = {
      id: "r",
      sourceFieldId: "a",
      operator: c.operator,
      value: c.value,
      action: "show",
    } as LogicRule;
    const answers: Record<string, unknown> = "answer" in c ? { a: c.answer } : {};
    expect(evaluateLogic(rule, answers)).toBe(c.expected);
  });
});

/** Presses Next until the form ends or returns to a step it has already shown. */
function walk(fields: FormFieldDef[], steps: number[], answers: Record<string, unknown>) {
  const path: number[] = [];
  const shown: string[] = [];
  let step: number | null = steps[0];
  while (step !== null && !path.includes(step)) {
    path.push(step);
    const known = answersOnPath(fields, path, answers);
    for (const f of fields) {
      if (f.step === step && isFieldVisible(f, known)) shown.push(f.id);
    }
    step = nextStep(fields, steps, path, answers);
  }
  return { path, shown };
}

describe("step path", () => {
  it.each(cases.paths.filter((c) => c.multiStep))("$name", (c) => {
    const fields = c.fields as unknown as FormFieldDef[];
    const steps = [...new Set(fields.map((f) => f.step))].sort((a, b) => a - b);
    const { path, shown } = walk(fields, steps, c.answers);
    expect(path).toEqual(c.path);
    expect(shown).toEqual(c.visible);
  });
});
