"use client";

import * as React from "react";
import {
  BetweenHorizontalStart,
  Heading,
  Plus,
  Type,
} from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import {
  FIELD_TYPE_LABELS,
  type FieldType,
} from "@/types/form";
import { FieldIcon } from "./field-icons";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const GROUPS: { title: string; types: FieldType[] }[] = [
  {
    title: "Text",
    types: ["short_text", "long_text", "email", "phone", "number", "date"],
  },
  {
    title: "Choice",
    types: ["single_choice", "multiple_choice", "dropdown"],
  },
  {
    title: "Rating",
    types: ["rating", "nps"],
  },
  {
    title: "Layout",
    types: ["section_heading", "page_break", "file_upload"],
  },
];

export function FloatingFieldToolbar({ className }: { className?: string }) {
  const addField = useBuilderStore((s) => s.addField);
  const [open, setOpen] = React.useState(false);

  const handleAdd = (type: FieldType) => {
    addField(type);
    setOpen(false);
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1 rounded-full border border-border/60 bg-card p-1.5 shadow-md",
        className,
      )}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button
                size="icon"
                className="h-10 w-10 rounded-full shadow-sm"
                aria-label="Add question"
              >
                <Plus className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="left">Add question</TooltipContent>
        </Tooltip>
        <PopoverContent
          side="left"
          align="start"
          sideOffset={12}
          className="w-56 p-2"
        >
          <div className="max-h-[min(420px,70vh)] space-y-3 overflow-y-auto scrollbar-thin">
            {GROUPS.map((group) => (
              <div key={group.title}>
                <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.types.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleAdd(type)}
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                    >
                      <FieldIcon type={type} className="h-4 w-4 text-muted-foreground" />
                      {FIELD_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <ToolbarButton
        label="Add title"
        onClick={() => addField("section_heading")}
      >
        <Heading className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarButton
        label="Add text"
        onClick={() => addField("short_text")}
      >
        <Type className="h-4 w-4" />
      </ToolbarButton>

      <ToolbarButton
        label="Add section"
        onClick={() => addField("page_break")}
      >
        <BetweenHorizontalStart className="h-4 w-4" />
      </ToolbarButton>
    </div>
  );
}

function ToolbarButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="h-9 w-9 rounded-full text-muted-foreground"
          onClick={onClick}
          aria-label={label}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  );
}
