"use client";

import * as React from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus, Printer, X } from "lucide-react";
import { Shop } from "@/components/shop/shop";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/modal";
import { useBuilderStore } from "@/stores/use-builder-store";
import type { FieldType } from "@/types/form";
import { cn } from "@/lib/utils";
import { FieldEditorPanel } from "./field-editor-panel";
import { SHEET_ID, Sheet } from "./sheet";
import { HeldPiece, PIECE_PREFIX, TypeCase } from "./type-case";

const isPiece = (id: unknown) => String(id).startsWith(PIECE_PREFIX);

/** A piece lands where the pointer is. A question already on the sheet moves among the others. */
const detect: CollisionDetection = (args) => {
  if (!isPiece(args.active.id)) {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => c.id !== SHEET_ID),
    });
  }
  const hits = pointerWithin(args);
  const onField = hits.filter((h) => h.id !== SHEET_ID);
  return onField.length > 0 ? onField : hits;
};

/**
 * Where a form is set: the type case, the sheet in its frame, and the panel for
 * the chosen question. `press` is the printing press under that panel.
 */
export function SettingTable({ press, className }: { press: React.ReactNode; className?: string }) {
  const fields = useBuilderStore((s) => s.fields);
  const reorderFields = useBuilderStore((s) => s.reorderFields);
  const addField = useBuilderStore((s) => s.addField);
  const [held, setHeld] = React.useState<FieldType | null>(null);
  const [insertAt, setInsertAt] = React.useState<number | null>(null);
  const [drawer, setDrawer] = React.useState<"case" | "editor" | "press" | null>(null);
  const close = () => setDrawer(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const placeOf = ({ active, over }: DragMoveEvent | DragEndEvent): number | null => {
    if (!over || !isPiece(active.id)) return null;
    const index = fields.findIndex((f) => f.id === over.id);
    if (index === -1) return fields.length;
    const piece = active.rect.current.translated;
    if (!piece) return index;
    const middle = over.rect.top + over.rect.height / 2;
    return piece.top + piece.height / 2 > middle ? index + 1 : index;
  };

  const drop = (event: DragEndEvent) => {
    const { active, over } = event;
    setHeld(null);
    setInsertAt(null);
    if (isPiece(active.id)) {
      const index = placeOf(event);
      if (index !== null && held) addField(held, index);
      return;
    }
    if (!over || active.id === over.id) return;
    const ids = fields.map((f) => f.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from !== -1 && to !== -1) reorderFields(arrayMove(ids, from, to));
  };

  return (
    <DndContext
      id="setting-table"
      sensors={sensors}
      collisionDetection={detect}
      onDragStart={({ active }) => {
        if (isPiece(active.id)) {
          setHeld(String(active.id).slice(PIECE_PREFIX.length) as FieldType);
        }
      }}
      onDragMove={(event) => setInsertAt(placeOf(event))}
      onDragCancel={() => {
        setHeld(null);
        setInsertAt(null);
      }}
      onDragEnd={drop}
    >
      <div
        className={cn(
          "grid min-h-0 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-4 lg:grid-cols-[15rem_minmax(0,1fr)_18rem] lg:grid-rows-1 lg:gap-5",
          className,
        )}
      >
        <Shop className="hidden min-h-0 flex-col overflow-y-auto rounded-card bg-(--shop-case) p-4.5 lg:flex">
          <h2 className="display text-2xl">Type case</h2>
          <p className="mt-1 mb-4 text-sm text-muted">Drag a piece onto the sheet, or press it</p>
          <TypeCase />
        </Shop>

        <div
          data-frame
          className="min-h-0 min-w-0 overflow-x-clip overflow-y-auto rounded-card border-8 border-(--shop-case) bg-(--shop-bed) p-3 pt-5 sm:p-7"
        >
          <Sheet insertAt={insertAt} onEdit={() => setDrawer("editor")} />
        </div>

        <div className="hidden min-h-0 flex-col gap-4 lg:flex">
          <div className="card min-h-0 flex-1 gap-0 overflow-hidden p-0">
            <FieldEditorPanel />
          </div>
          {press}
        </div>

        <div className="flex gap-2 lg:hidden">
          <Button className="flex-1" onClick={() => setDrawer("case")}>
            <Plus />
            Add question
          </Button>
          <Button variant="primary" className="flex-1" onClick={() => setDrawer("press")}>
            <Printer />
            Press
          </Button>
        </div>
      </div>

      <Drawer open={drawer !== null} onOpenChange={(o) => !o && close()} title={drawer === "case" ? "Type case" : drawer === "press" ? "Press" : "Edit question"}>
        <div className="flex items-center justify-between">
          <h2 className="drawer-title">
            {drawer === "case" ? "Type case" : drawer === "press" ? "Press" : "Edit question"}
          </h2>
          <Button size="sm" icon variant="ghost" aria-label="Close" onClick={close}>
            <X />
          </Button>
        </div>
        {drawer === "case" && (
          <Shop className="rounded-box bg-(--shop-case) p-4 pb-5">
            <TypeCase onAdd={close} />
          </Shop>
        )}
        {drawer === "editor" && (
          <div className="-mx-4">
            <FieldEditorPanel />
          </div>
        )}
        {drawer === "press" && press}
      </Drawer>

      <DragOverlay dropAnimation={null}>{held && <HeldPiece type={held} />}</DragOverlay>
    </DndContext>
  );
}
