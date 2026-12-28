"use client";

import * as React from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Paper } from "@/components/shop/shop";
import { useBuilderStore } from "@/stores/use-builder-store";
import { cn } from "@/lib/utils";
import { AutoGrowTextarea } from "./auto-grow-textarea";
import { FieldCard } from "./field-card";

export const SHEET_ID = "sheet";

/** The form as the sheet being set. `insertAt` shows where a held piece would go. */
export function Sheet({
  insertAt,
  onEdit,
}: {
  insertAt: number | null;
  onEdit?: () => void;
}) {
  const fields = useBuilderStore((s) => s.fields);
  const title = useBuilderStore((s) => s.title);
  const description = useBuilderStore((s) => s.description);
  const color = useBuilderStore((s) => s.theme.primaryColor);
  const setTitle = useBuilderStore((s) => s.setTitle);
  const setDescription = useBuilderStore((s) => s.setDescription);
  const selectField = useBuilderStore((s) => s.selectField);
  const selectedFieldId = useBuilderStore((s) => s.selectedFieldId);
  const { setNodeRef } = useDroppable({ id: SHEET_ID });
  const list = React.useRef<HTMLDivElement>(null);

  // A question that was just added can be below the edge of the frame.
  const count = React.useRef(fields.length);
  React.useEffect(() => {
    const added = fields.length > count.current;
    count.current = fields.length;
    const el = list.current?.querySelector<HTMLElement>(`[data-field="${selectedFieldId}"]`);
    const frame = el?.closest<HTMLElement>("[data-frame]");
    if (!added || !el || !frame) return;
    const a = el.getBoundingClientRect();
    const b = frame.getBoundingClientRect();
    if (a.bottom > b.bottom) frame.scrollTop += a.bottom - b.bottom + 32;
    else if (a.top < b.top) frame.scrollTop += a.top - b.top - 32;
  }, [fields.length, selectedFieldId]);

  let page = 1;

  return (
    <Paper className="paper-shadow mx-auto w-full max-w-2xl">
      <div ref={setNodeRef} className="min-h-[34rem]">
        <div className="h-2" style={{ background: color }} />
        <div
          className="grid gap-1.5 px-6 pt-8 pb-5 sm:px-12 sm:pt-10"
          onMouseDown={() => selectField(null)}
        >
          <AutoGrowTextarea
            value={title}
            onChange={setTitle}
            aria-label="Form title"
            className="bare display pb-1.5! text-3xl leading-tight sm:text-4xl"
            placeholder="Untitled form"
          />
          <AutoGrowTextarea
            value={description}
            onChange={setDescription}
            multiline
            aria-label="Form description"
            className="bare text-muted"
            placeholder="Form description"
          />
        </div>

        <div ref={list} className="grid gap-3 px-3 pb-10 sm:px-8">
          <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
            {fields.map((field, i) => {
              if (field.type === "page_break") page += 1;
              return (
                <React.Fragment key={field.id}>
                  {insertAt === i && <InsertLine />}
                  <FieldCard
                    field={field}
                    page={page}
                    selected={selectedFieldId === field.id}
                    onEdit={onEdit}
                  />
                </React.Fragment>
              );
            })}
          </SortableContext>
          {insertAt === fields.length && <InsertLine />}
          {fields.length === 0 && (
            <div
              className={cn(
                "mx-3 grid justify-items-center gap-1 rounded-field border-2 border-dashed px-4 py-12 text-center sm:mx-4",
                insertAt === null ? "border-edge" : "border-primary-text",
              )}
            >
              <p className="display text-xl">No questions yet</p>
              <p className="text-sm text-muted">
                <span className="hidden lg:inline">
                  Drag a piece from the type case and drop it here, or press it.
                </span>
                <span className="lg:hidden">Press “Add question” and choose a piece.</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </Paper>
  );
}

function InsertLine() {
  return <div className="h-1 rounded-full bg-[#c9a363]" aria-hidden />;
}
