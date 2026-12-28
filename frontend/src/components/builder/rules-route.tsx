"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Paper } from "@/components/shop/shop";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/modal";
import { describeCondition, describeEffect } from "@/lib/describe-logic";
import { useBuilderStore } from "@/stores/use-builder-store";
import { FIELD_TYPE_LABELS, type FormFieldDef, type LogicRule } from "@/types/form";
import { cn } from "@/lib/utils";
import { FieldEditorPanel } from "./field-editor-panel";

const END = "end";
const LANE = 11;
const MAX_LANES = 4;

interface Branch {
  id: string;
  from: string;
  to: string;
  hides: boolean;
}

/** Where a rule's line goes: to its own question, to the start of a page, or to the end. */
function branchOf(rule: LogicRule, field: FormFieldDef, fields: FormFieldDef[]): Branch | null {
  const to =
    rule.action === "end_form"
      ? END
      : rule.action === "go_to_step"
        ? fields.find((f) => f.step === rule.targetStep)?.id
        : field.id;
  // A jump leaves from the question that carries it: that is where it is decided.
  const from = rule.action === "show" || rule.action === "hide" ? rule.sourceFieldId : field.id;
  if (!to || to === from || !fields.some((f) => f.id === from)) return null;
  return { id: rule.id, from, to, hides: rule.action === "hide" };
}

/** The form as a route: one stop per question, and a brass line for every rule. */
export function RulesRoute() {
  const fields = useBuilderStore((s) => s.fields);
  const multiStep = useBuilderStore((s) => s.settings.multiStep);
  const selectedFieldId = useBuilderStore((s) => s.selectedFieldId);
  const selectField = useBuilderStore((s) => s.selectField);
  const [editing, setEditing] = React.useState(false);

  const stops = fields.filter((f) => f.type !== "page_break");
  const branches = fields.flatMap((f) =>
    f.logic.flatMap((rule) => branchOf(rule, f, stops) ?? []),
  );
  const ruleCount = fields.reduce((n, f) => n + f.logic.length, 0);

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-h-0 overflow-y-auto rounded-card border-8 border-(--shop-case) bg-(--shop-bed) p-3 sm:p-7">
        <Paper className="paper-shadow mx-auto max-w-3xl px-4 pt-8 pb-10 sm:px-10">
          <h1 className="display text-3xl sm:text-4xl">The way through</h1>
          <p className="mt-2 text-muted">
            {stops.length === 0
              ? "Add questions first. Then a question can depend on an earlier answer."
              : ruleCount === 0
                ? "Everyone sees every question. Press one to make it depend on an answer."
                : "Each brass line is a rule. Press a question to change what it depends on."}
          </p>
          {stops.length > 0 && (
            <Route branches={branches}>
              {stops.map((field, i) => {
                const newPage = multiStep && field.step !== stops[i - 1]?.step;
                return (
                  <li key={field.id} data-stop={field.id} className="relative">
                    {newPage && (
                      <p className="pt-3 pb-1 text-xs font-medium text-muted">Page {field.step}</p>
                    )}
                    <button
                      type="button"
                      aria-pressed={field.id === selectedFieldId}
                      onClick={() => {
                        selectField(field.id);
                        // The editor is beside the route on a wide screen.
                        if (window.matchMedia("(width < 64rem)").matches) setEditing(true);
                      }}
                      className={cn(
                        "grid w-full cursor-pointer gap-1 rounded-field px-3 py-2.5 text-left ring-inset focus-visible:outline-2 focus-visible:outline-primary-text",
                        field.id === selectedFieldId
                          ? "bg-primary/5 ring-2 ring-primary-text"
                          : "hover:bg-hover",
                      )}
                    >
                      <span className="flex min-w-0 items-baseline justify-between gap-3">
                        <span className="min-w-0 font-medium wrap-anywhere">
                          {field.label || "Untitled question"}
                        </span>
                        <span className="shrink-0 text-xs text-muted">
                          {FIELD_TYPE_LABELS[field.type]}
                        </span>
                      </span>
                      {field.logic.map((rule) => (
                        <span key={rule.id} className="text-sm wrap-anywhere text-accent-text">
                          <strong className="font-semibold">{describeEffect(rule)}</strong> when{" "}
                          {describeCondition(rule, fields)}
                        </span>
                      ))}
                    </button>
                  </li>
                );
              })}
              <li data-stop={END} className="px-3 pt-3 text-sm text-muted">
                Sent
              </li>
            </Route>
          )}
        </Paper>
      </div>

      <div className="card hidden min-h-0 gap-0 overflow-hidden p-0 lg:flex">
        <FieldEditorPanel start="logic" />
      </div>
      <Drawer open={editing} onOpenChange={setEditing} title="Edit rules">
        <div className="flex items-center justify-between">
          <h2 className="drawer-title">Edit rules</h2>
          <Button size="sm" icon variant="ghost" aria-label="Close" onClick={() => setEditing(false)}>
            <X />
          </Button>
        </div>
        <div className="-mx-4">
          <FieldEditorPanel start="logic" />
        </div>
      </Drawer>
    </div>
  );
}

/** Gives every branch a lane so that lines which overlap run side by side. */
function assignLanes(spans: { id: string; top: number; bottom: number }[]) {
  const ends: number[] = [];
  const lanes = new Map<string, number>();
  for (const s of [...spans].sort((a, b) => a.top - b.top)) {
    let lane = ends.findIndex((end) => end <= s.top);
    if (lane === -1) lane = ends.length;
    ends[lane] = s.bottom;
    lanes.set(s.id, lane % MAX_LANES);
  }
  return lanes;
}

function Route({ branches, children }: { branches: Branch[]; children: React.ReactNode }) {
  const list = React.useRef<HTMLOListElement>(null);
  const [stops, setStops] = React.useState<Record<string, number>>({});

  // The stops are as tall as their words, so the lines are drawn from where they really are.
  React.useLayoutEffect(() => {
    const ol = list.current;
    if (!ol) return;
    const measure = () => {
      const next: Record<string, number> = {};
      for (const li of ol.querySelectorAll<HTMLElement>("[data-stop]")) {
        const target = li.querySelector("button") ?? li;
        const box = target.getBoundingClientRect();
        next[li.dataset.stop!] = box.top - ol.getBoundingClientRect().top + 22;
      }
      setStops((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(ol);
    return () => observer.disconnect();
  }, [children]);

  const lanes = assignLanes(
    branches.map((b) => ({
      id: b.id,
      top: Math.min(stops[b.from] ?? 0, stops[b.to] ?? 0),
      bottom: Math.max(stops[b.from] ?? 0, stops[b.to] ?? 0),
    })),
  );
  const used = branches.length === 0 ? 0 : Math.max(...lanes.values()) + 1;
  const main = used * LANE + 14;
  const ys = Object.entries(stops);
  const first = Math.min(...ys.map(([, y]) => y));
  const last = stops[END] ?? 0;

  return (
    <div className="relative mt-6" style={{ paddingLeft: main + 14 }}>
      {ys.length > 0 && (
        <svg className="pointer-events-none absolute inset-y-0 left-0 h-full overflow-visible" width={main + 14} aria-hidden>
          <path d={`M${main} ${first}V${last}`} className="stroke-primary" strokeWidth="4" />
          {branches.map((b) => {
            const a = stops[b.from];
            const z = stops[b.to];
            if (a === undefined || z === undefined) return null;
            const x = main - 10 - ((lanes.get(b.id) ?? 0) + 1) * LANE;
            const r = z > a ? 9 : -9;
            return (
              <path
                key={b.id}
                d={`M${main - 6} ${a}H${x + 9}Q${x} ${a} ${x} ${a + r}V${z - r}Q${x} ${z} ${x + 9} ${z}H${main - 11}`}
                fill="none"
                stroke="#b98f4d"
                strokeWidth="2.5"
                strokeDasharray={b.hides ? "4 4" : undefined}
              />
            );
          })}
          {branches.map((b) =>
            stops[b.to] === undefined ? null : (
              <path key={b.id} d={`M${main - 13} ${stops[b.to] - 5}l8 5l-8 5z`} fill="#b98f4d" />
            ),
          )}
          {ys.map(([id, y]) => (
            <circle
              key={id}
              cx={main}
              cy={y}
              r="6"
              fill="var(--shop-paper)"
              className={id === END ? "fill-primary stroke-primary" : "stroke-primary"}
              strokeWidth="3"
            />
          ))}
        </svg>
      )}
      <ol ref={list} className="relative grid gap-1">
        {children}
      </ol>
    </div>
  );
}
