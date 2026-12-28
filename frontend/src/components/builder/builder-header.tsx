"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CloudOff,
  Code2,
  EyeOff,
  FileJson,
  Link2,
  MoreVertical,
  Play,
  Printer,
  Redo2,
  Undo2,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AccountMenu } from "@/components/layout/account-menu";
import { Button, buttonClass } from "@/components/ui/button";
import { Dropdown, MenuDivider, MenuItem } from "@/components/ui/dropdown";
import { Spinner } from "@/components/ui/loading";
import { Tabs } from "@/components/ui/tabs";
import type { View } from "@/lib/form-views";
import { formatRelative } from "@/lib/utils";

export type AutosaveState = {
  status: "idle" | "saving" | "saved" | "error";
  lastSavedAt: number | null;
  isDirty: boolean;
};

interface BuilderHeaderProps {
  title: string;
  onTitleChange: (value: string) => void;
  published: boolean;
  view: View;
  onViewChange: (view: View) => void;
  answerCount: number;
  trying: boolean;
  onTryingChange: (trying: boolean) => void;
  autosave: AutosaveState;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onShare: () => void;
  onEmbed: () => void;
  onSchema: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
}

export function BuilderHeader(props: BuilderHeaderProps) {
  const { view, trying } = props;
  const editable = view === "set" || view === "rules" || view === "settings";

  return (
    <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 pt-3 pb-3 sm:px-5 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          href="/dashboard"
          aria-label="Back to your forms"
          title="Back to your forms"
          className="flex shrink-0 items-center gap-1 rounded-field text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-text"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <Logo size={30} />
        </Link>
        <input
          value={props.title}
          onChange={(e) => props.onTitleChange(e.target.value)}
          readOnly={trying}
          aria-label="Form name"
          className="bare display truncate text-xl"
          placeholder="Untitled form"
        />
      </div>

      <div className="flex items-center justify-end gap-1 xl:col-start-3">
        {!trying && <Autosave {...props.autosave} />}
        {!trying && editable && (
          <span className="hidden sm:flex">
            <Button icon variant="ghost" onClick={props.onUndo} disabled={!props.canUndo} aria-label="Undo">
              <Undo2 />
            </Button>
            <Button icon variant="ghost" onClick={props.onRedo} disabled={!props.canRedo} aria-label="Redo">
              <Redo2 />
            </Button>
          </span>
        )}
        {trying ? (
          <Button onClick={() => props.onTryingChange(false)}>
            <ArrowLeft />
            Back to editor
          </Button>
        ) : (
          <>
            <Button className="mx-1" onClick={() => props.onTryingChange(true)}>
              <Play />
              Try it
            </Button>
            <Dropdown
              label="Form menu"
              place="bottom-end"
              className="min-w-48!"
              buttonClassName={buttonClass({ variant: "ghost", icon: true })}
              button={<MoreVertical />}
            >
              {props.published ? (
                <MenuItem icon={EyeOff} onClick={props.onUnpublish}>
                  Unpublish
                </MenuItem>
              ) : (
                <MenuItem icon={Printer} onClick={props.onPublish}>
                  Publish
                </MenuItem>
              )}
              <MenuDivider />
              <MenuItem icon={Link2} onClick={props.onShare}>
                Share link
              </MenuItem>
              <MenuItem icon={Code2} onClick={props.onEmbed}>
                Embed
              </MenuItem>
              <MenuItem icon={FileJson} onClick={props.onSchema}>
                Schema
              </MenuItem>
            </Dropdown>
            <span className="hidden sm:block">
              <AccountMenu />
            </span>
          </>
        )}
      </div>

      {!trying && (
        <nav
          aria-label="Form sections"
          className="col-span-full min-w-0 justify-self-center xl:col-span-1 xl:col-start-2 xl:row-start-1"
        >
          <Tabs
            label="Form sections"
            className="max-sm:text-xs [&>.tab]:max-sm:px-2.5! [&>.tab]:max-[23rem]:px-1.5!"
            value={view}
            onValueChange={props.onViewChange}
            tabs={[
              { value: "set", label: "Set" },
              { value: "rules", label: "Rules" },
              {
                value: "answers",
                label: (
                  <>
                    Answers
                    {props.answerCount > 0 && (
                      <span className="max-sm:sr-only"> {props.answerCount.toLocaleString("en-US")}</span>
                    )}
                  </>
                ),
              },
              { value: "numbers", label: "Numbers" },
              { value: "settings", label: "Settings" },
            ]}
          />
        </nav>
      )}
    </header>
  );
}

/** One word on wide screens and an icon on phones. */
export function Autosave({ status, lastSavedAt, isDirty }: AutosaveState) {
  let icon: React.ReactNode;
  let label: string;
  if (status === "saving") {
    icon = <Spinner />;
    label = "Saving";
  } else if (status === "error") {
    icon = <CloudOff className="size-4 text-danger-text" aria-hidden />;
    label = "Not saved";
  } else if (isDirty) {
    icon = <span className="status warning" />;
    label = "Unsaved changes";
  } else if (lastSavedAt) {
    icon = <Check className="size-4 text-success-text" aria-hidden />;
    label = "Saved";
  } else {
    return null;
  }
  return (
    <span
      className="flex items-center gap-1.5 px-1 text-sm whitespace-nowrap text-muted"
      title={lastSavedAt ? `Saved ${formatRelative(lastSavedAt)}` : undefined}
    >
      {icon}
      <span className="max-md:sr-only">{label}</span>
    </span>
  );
}
