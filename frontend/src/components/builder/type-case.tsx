"use client";

import * as React from "react";
import { useDraggable } from "@dnd-kit/core";
import {
  ChevronDown,
  CircleDot,
  FileUp,
  Phone,
  SquareCheck,
  Star,
} from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import { FIELD_TYPE_LABELS, type FieldType } from "@/types/form";
import { cn } from "@/lib/utils";

/** The letter or picture cast on each piece, in the order they lie in the case. */
const PIECES: [FieldType, React.ReactNode][] = [
  ["short_text", "Aa"],
  ["long_text", "¶"],
  ["email", "@"],
  ["phone", <Phone key="i" />],
  ["number", "Nº"],
  ["date", "31"],
  ["single_choice", <CircleDot key="i" />],
  ["multiple_choice", <SquareCheck key="i" />],
  ["dropdown", <ChevronDown key="i" />],
  ["rating", <Star key="i" fill="currentColor" />],
  ["nps", "10"],
  ["file_upload", <FileUp key="i" />],
  ["section_heading", "H"],
  ["page_break", "2"],
];

export const PIECE_PREFIX = "piece:";

/** The brass type. Press a piece to add it at the end, or drag it onto the sheet. */
export function TypeCase({ onAdd }: { onAdd?: () => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-3" aria-label="Kinds of questions">
      {PIECES.map(([type, face]) => (
        <li key={type}>
          <Piece type={type} onAdd={onAdd}>
            {face}
          </Piece>
        </li>
      ))}
    </ul>
  );
}

function Piece({
  type,
  onAdd,
  children,
}: {
  type: FieldType;
  onAdd?: () => void;
  children: React.ReactNode;
}) {
  const addField = useBuilderStore((s) => s.addField);
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: PIECE_PREFIX + type,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      /* Only the pointer drags. Enter and Space press the piece like any button. */
      onPointerDown={listeners?.onPointerDown as React.PointerEventHandler}
      onClick={() => {
        addField(type);
        onAdd?.();
      }}
      className={cn("brass w-full lg:touch-none", isDragging && "opacity-40")}
    >
      <PieceFace type={type}>{children}</PieceFace>
    </button>
  );
}

function PieceFace({ type, children }: { type: FieldType; children: React.ReactNode }) {
  return (
    <span className="grid h-13 content-center justify-items-center gap-1">
      <span className="display grid h-6 place-items-center text-xl leading-none [&>svg]:size-4.5" aria-hidden>
        {children}
      </span>
      <span className="text-xs leading-none font-medium">{FIELD_TYPE_LABELS[type]}</span>
    </span>
  );
}

/** The piece in your hand while you drag it. */
export function HeldPiece({ type }: { type: FieldType }) {
  const face = PIECES.find(([t]) => t === type)?.[1];
  return (
    <div className="brass w-26 rotate-3 cursor-grabbing">
      <PieceFace type={type}>{face}</PieceFace>
    </div>
  );
}
