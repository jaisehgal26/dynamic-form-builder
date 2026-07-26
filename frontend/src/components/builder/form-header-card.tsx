"use client";

import { useBuilderStore } from "@/stores/use-builder-store";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function FormHeaderCard() {
  const title = useBuilderStore((s) => s.title);
  const description = useBuilderStore((s) => s.description);
  const setTitle = useBuilderStore((s) => s.setTitle);
  const setDescription = useBuilderStore((s) => s.setDescription);
  const selectField = useBuilderStore((s) => s.selectField);

  return (
    <div
      className="overflow-hidden rounded-lg border border-border/50 bg-card shadow-sm"
      onMouseDown={() => selectField(null)}
    >      <div className="h-2 bg-primary" />
      <div className="space-y-1 px-6 pb-6 pt-5">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-auto border-0 bg-transparent px-0 text-[2rem] font-normal tracking-tight shadow-none focus-visible:ring-0"
          placeholder="Untitled form"
        />
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="min-h-0 resize-none border-0 bg-transparent px-0 py-0 text-sm text-muted-foreground shadow-none focus-visible:ring-0"
          rows={1}
          placeholder="Form description"
        />
      </div>
    </div>
  );
}
