"use client";

import * as React from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import { FieldCard } from "./field-card";
import { FormHeaderCard } from "./form-header-card";
import { FloatingFieldToolbar } from "./floating-field-toolbar";
import { Button } from "@/components/ui/button";

export function BuilderQuestionsWorkspace() {
  const fields = useBuilderStore((s) => s.fields);
  const selectedFieldId = useBuilderStore((s) => s.selectedFieldId);
  const reorderFields = useBuilderStore((s) => s.reorderFields);
  const addField = useBuilderStore((s) => s.addField);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = fields.map((f) => f.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;
    reorderFields(arrayMove(ids, oldIndex, newIndex));
  };

  const showToolbarOnHeader = !selectedFieldId;

  return (
    <div className="flex justify-center px-4 py-6 sm:px-6 lg:pr-24">
      <div className="w-full max-w-[640px] space-y-3">
        <CardWithToolbar showToolbar={showToolbarOnHeader}>
          <FormHeaderCard />
        </CardWithToolbar>

        {fields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border/60 bg-card/50 px-6 py-12 text-center shadow-sm">
            <p className="text-sm text-muted-foreground">
              Click the <span className="font-medium text-foreground">+</span>{" "}
              button beside the form title to add your first question.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-4 lg:hidden"
              onClick={() => addField("short_text")}
            >
              <Plus className="h-4 w-4" />
              Add question
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={fields.map((f) => f.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {fields.map((field, idx) => (
                  <CardWithToolbar
                    key={field.id}
                    showToolbar={selectedFieldId === field.id}
                  >
                    <FieldCard
                      field={field}
                      index={idx}
                      selected={selectedFieldId === field.id}
                    />
                  </CardWithToolbar>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
}

/** Card stays full width; toolbar floats outside to the right (Google Forms style). */
function CardWithToolbar({
  children,
  showToolbar,
}: {
  children: React.ReactNode;
  showToolbar: boolean;
}) {
  return (
    <div className="relative w-full">
      {children}
      {showToolbar && (
        <FloatingFieldToolbar className="absolute left-[calc(100%+0.75rem)] top-8 z-10 hidden lg:flex" />
      )}
    </div>
  );
}
