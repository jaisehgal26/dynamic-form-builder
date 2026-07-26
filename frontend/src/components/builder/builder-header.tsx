"use client";

import * as React from "react";
import {
  ArrowLeft,
  BarChart3,
  Check,
  CloudOff,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson,
  FileText,
  Link2,
  Loader2,
  Redo2,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn, formatRelative } from "@/lib/utils";

export type BuilderTab = "questions" | "responses" | "settings";
export type BuilderOverlay = "preview" | "analytics" | null;

interface BuilderHeaderProps {
  title: string;
  onTitleChange: (value: string) => void;
  status: "draft" | "published" | "archived";
  tab: BuilderTab;
  onTabChange: (tab: BuilderTab) => void;
  overlay: BuilderOverlay;
  onOverlayChange: (overlay: BuilderOverlay) => void;
  autosaveStatus: "idle" | "saving" | "saved" | "error";
  lastSavedAt: number | null;
  isDirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onShare: () => void;
  onEmbed: () => void;
  onSchema: () => void;
  publishing: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
}

export function BuilderHeader({
  title,
  onTitleChange,
  status,
  tab,
  onTabChange,
  overlay,
  onOverlayChange,
  autosaveStatus,
  lastSavedAt,
  isDirty,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onShare,
  onEmbed,
  onSchema,
  publishing,
  onPublish,
  onUnpublish,
}: BuilderHeaderProps) {
  const inOverlay = overlay !== null;

  return (
    <header className="shrink-0 border-b border-border/60 bg-background">
      {/* Top deck — title + actions */}
      <div className="flex h-12 items-center gap-2 px-3 sm:px-4">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <FileText className="h-4 w-4" />
        </div>

        <Input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          readOnly={inOverlay}
          className={cn(
            "h-8 min-w-0 max-w-[10rem] border-0 bg-transparent px-0 text-sm font-medium shadow-none focus-visible:ring-0 sm:max-w-xs lg:max-w-sm",
            inOverlay && "cursor-default opacity-90",
          )}
          placeholder="Untitled form"
        />

        {!inOverlay && (
          <AutosaveIcon
            status={autosaveStatus}
            lastSavedAt={lastSavedAt}
            isDirty={isDirty}
          />
        )}

        <div className="flex-1" />

        {inOverlay ? (
          <Button
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 text-muted-foreground"
            onClick={() => onOverlayChange(null)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to editor</span>
          </Button>
        ) : (
          <div className="flex items-center gap-0.5">
            <ToolbarIcon
              label="Preview"
              onClick={() => onOverlayChange("preview")}
            >
              <Eye className="h-4 w-4" />
            </ToolbarIcon>

            <div className="mx-0.5 hidden h-5 w-px bg-border/70 sm:block" />

            <div className="hidden items-center sm:flex">
              <ToolbarIcon label="Undo" onClick={onUndo} disabled={!canUndo}>
                <Undo2 className="h-4 w-4" />
              </ToolbarIcon>
              <ToolbarIcon label="Redo" onClick={onRedo} disabled={!canRedo}>
                <Redo2 className="h-4 w-4" />
              </ToolbarIcon>
            </div>

            <div className="mx-0.5 hidden h-5 w-px bg-border/70 md:block" />

            <ToolbarIcon label="Share link" onClick={onShare}>
              <Link2 className="h-4 w-4" />
            </ToolbarIcon>
            <ToolbarIcon
              label="Embed"
              onClick={onEmbed}
              className="hidden md:inline-flex"
            >
              <Code2 className="h-4 w-4" />
            </ToolbarIcon>
            <ToolbarIcon
              label="Schema"
              onClick={onSchema}
              className="hidden lg:inline-flex"
            >
              <FileJson className="h-4 w-4" />
            </ToolbarIcon>
            <ToolbarIcon
              label="Analytics"
              onClick={() => onOverlayChange("analytics")}
              className="hidden md:inline-flex"
            >
              <BarChart3 className="h-4 w-4" />
            </ToolbarIcon>

            <div className="mx-1 hidden h-5 w-px bg-border/70 sm:block" />

            {status === "published" ? (
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1.5"
                onClick={onUnpublish}
                disabled={publishing}
              >
                {publishing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Unpublish</span>
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-8 gap-1.5 bg-primary px-3 hover:bg-primary/90"
                onClick={onPublish}
                disabled={publishing}
              >
                {publishing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ExternalLink className="h-3.5 w-3.5" />
                )}
                Publish
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Bottom deck — centered tabs (hidden in overlay modes) */}
      {!inOverlay && (
        <div className="flex h-10 items-center justify-center border-t border-border/40 px-3">
          <nav className="flex items-center gap-1" aria-label="Form sections">
            {(
              [
                ["questions", "Questions"],
                ["responses", "Responses"],
                ["settings", "Settings"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => onTabChange(value)}
                className={cn(
                  "relative px-4 py-2 text-sm font-medium transition-colors",
                  tab === value
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                {tab === value && (
                  <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
                )}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

function ToolbarIcon({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={onClick}
          disabled={disabled}
          className={cn("h-8 w-8 text-muted-foreground", className)}
          aria-label={label}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function AutosaveIcon({
  status,
  lastSavedAt,
  isDirty,
}: {
  status: "idle" | "saving" | "saved" | "error";
  lastSavedAt: number | null;
  isDirty: boolean;
}) {
  let icon: React.ReactNode = null;
  let label = "All changes saved";

  if (status === "saving") {
    icon = <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />;
    label = "Saving…";
  } else if (status === "error") {
    icon = <CloudOff className="h-3 w-3 text-destructive" />;
    label = "Save failed";
  } else if (isDirty) {
    icon = <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />;
    label = "Unsaved changes";
  } else if (lastSavedAt) {
    icon = <Check className="h-3 w-3 text-emerald-500" />;
    label = `Saved ${formatRelative(lastSavedAt)}`;
  }

  if (!icon) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center">
          {icon}
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
