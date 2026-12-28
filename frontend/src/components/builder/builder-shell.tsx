"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Download, ExternalLink, Upload } from "lucide-react";
import {
  BuilderStart,
  useBuilderStore,
  type BuilderData,
} from "@/stores/use-builder-store";
import { useDebounce } from "@/hooks/use-debounce";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { Button, buttonClass } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal, ModalActions } from "@/components/ui/modal";
import { VIEWS, findView, type View } from "@/lib/form-views";
import { markSeen, meetForms, readSeen, countNew } from "@/lib/seen-answers";
import { toast } from "@/lib/toast";
import { AnswersPanel } from "@/components/answers/answers-panel";
import { AnalyticsPanel } from "@/components/analytics/analytics-panel";
import { BuilderHeader } from "./builder-header";
import { FormPreview } from "./form-preview";
import { Press } from "./press";
import { RulesRoute } from "./rules-route";
import { SettingTable } from "./setting-table";
import { SettingsPanel } from "./settings-panel";
import type {
  FormFieldDef,
  FormSettings,
  FormTheme,
} from "@/types/form";

interface BuilderShellProps {
  formId: string;
  title: string;
  description: string;
  slug: string;
  status: "draft" | "published" | "archived";
  /** When the server last saved the form, and how many answers it has. */
  updatedAt: number;
  responseCount: number;
  initialFields: FormFieldDef[];
  initialSettings: FormSettings;
  initialTheme: FormTheme;
  initialAccess: {
    hasPassword: boolean;
    expiresAt: number | null;
    responseLimit: number | null;
    collectEmail: boolean;
  };
}

/** One form: setting it, its rules, its answers, its numbers and its settings. */
export function BuilderShell(props: BuilderShellProps) {
  const data = React.useMemo<BuilderData>(
    () => ({
      formId: props.formId,
      title: props.title,
      description: props.description,
      status: props.status,
      slug: props.slug,
      fields: props.initialFields,
      settings: props.initialSettings,
      theme: props.initialTheme,
      access: props.initialAccess,
    }),
    [
      props.formId,
      props.title,
      props.description,
      props.status,
      props.slug,
      props.initialFields,
      props.initialSettings,
      props.initialTheme,
      props.initialAccess,
    ],
  );
  return (
    <BuilderStart data={data}>
      <BuilderParts {...props} data={data} />
    </BuilderStart>
  );
}

function BuilderParts({ data, ...props }: BuilderShellProps & { data: BuilderData }) {
  const router = useRouter();
  const view = findView(usePathname().split("/").pop()) ?? "set";
  const init = useBuilderStore((s) => s.init);
  const fields = useBuilderStore((s) => s.fields);
  const title = useBuilderStore((s) => s.title);
  const description = useBuilderStore((s) => s.description);
  const settings = useBuilderStore((s) => s.settings);
  const theme = useBuilderStore((s) => s.theme);
  const access = useBuilderStore((s) => s.access);
  const status = useBuilderStore((s) => s.status);
  const slug = useBuilderStore((s) => s.slug);
  const isDirty = useBuilderStore((s) => s.isDirty);
  const autosaveStatus = useBuilderStore((s) => s.autosaveStatus);
  const lastSavedAt = useBuilderStore((s) => s.lastSavedAt);
  const setStatus = useBuilderStore((s) => s.setStatus);
  const setAutosaveStatus = useBuilderStore((s) => s.setAutosaveStatus);
  const markClean = useBuilderStore((s) => s.markClean);
  const acknowledgePasswordSaved = useBuilderStore(
    (s) => s.acknowledgePasswordSaved,
  );
  const setTitle = useBuilderStore((s) => s.setTitle);
  const importSchema = useBuilderStore((s) => s.importSchema);
  const undo = useBuilderStore((s) => s.undo);
  const redo = useBuilderStore((s) => s.redo);
  const past = useBuilderStore((s) => s.past);
  const future = useBuilderStore((s) => s.future);
  const selectField = useBuilderStore((s) => s.selectField);
  const selectedFieldId = useBuilderStore((s) => s.selectedFieldId);
  const deleteField = useBuilderStore((s) => s.deleteField);

  const [shareOpen, setShareOpen] = React.useState(false);
  const [embedOpen, setEmbedOpen] = React.useState(false);
  const [schemaOpen, setSchemaOpen] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [trying, setTrying] = React.useState(false);
  const [answerCount, setAnswerCount] = React.useState(props.responseCount);
  const [newAnswers, setNewAnswers] = React.useState(0);

  // The parts share this component, so nothing is lost or loaded again between them.
  const setView = (next: View) =>
    window.history.pushState(null, "", `/dashboard/forms/${props.formId}/${VIEWS[next]}`);

  React.useEffect(() => {
    meetForms([{ id: props.formId, responseCount: props.responseCount }]);
  }, [props.formId, props.responseCount]);

  // Opening the answers is what makes them no longer new.
  const onAnswersCounted = React.useCallback(
    (total: number, opened?: boolean) => {
      if (opened) setNewAnswers(countNew(readSeen(), props.formId, total));
      setAnswerCount(total);
      markSeen(props.formId, total);
    },
    [props.formId],
  );

  // Before the first paint, so the form that was open before is never shown.
  React.useLayoutEffect(() => {
    // Going back can bring an older copy of the page. What this tab saved, or is
    // still saving, is newer and must not be replaced by it.
    const now = useBuilderStore.getState();
    if (
      now.formId === props.formId &&
      (now.isDirty || (now.lastSavedAt ?? 0) >= props.updatedAt)
    ) {
      return;
    }
    init(data);
  }, [init, data, props.formId, props.updatedAt]);

  const snapshot = React.useMemo(
    () => ({ title, description, fields, settings, theme, access }),
    [title, description, fields, settings, theme, access],
  );
  const debouncedSnapshot = useDebounce(snapshot, 800);

  const saveRef = React.useRef<(snap: typeof snapshot) => Promise<void>>(
    async () => {},
  );
  saveRef.current = React.useCallback(
    async (snap: typeof snapshot) => {
      setAutosaveStatus("saving");
      try {
        const res = await fetch(`/api/forms/${props.formId}/schema`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: snap.title || "Untitled form",
            description: snap.description || null,
            settings: snap.settings,
            theme: snap.theme,
            fields: snap.fields,
            access: {
              password: snap.access.password,
              clearPassword: snap.access.clearPassword,
              expiresAt: snap.access.expiresAt,
              responseLimit: snap.access.responseLimit,
              collectEmail: snap.access.collectEmail,
            },
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Failed to save");
        }
        const data = await res.json();
        setAutosaveStatus("saved", data.savedAt ?? Date.now());
        // The plaintext password was sent once; don't keep it in memory or undo history.
        if (snap.access.password || snap.access.clearPassword) {
          acknowledgePasswordSaved({
            password: snap.access.password,
            clearPassword: snap.access.clearPassword,
          });
        }
        // Only mark clean if nothing changed while the request was in flight;
        // otherwise the newer edit would never be saved.
        const now = useBuilderStore.getState();
        if (
          now.title === snap.title &&
          now.description === snap.description &&
          now.fields === snap.fields &&
          now.settings === snap.settings &&
          now.theme === snap.theme &&
          now.access.expiresAt === snap.access.expiresAt &&
          now.access.responseLimit === snap.access.responseLimit &&
          now.access.collectEmail === snap.access.collectEmail &&
          now.access.password === null &&
          !now.access.clearPassword
        ) {
          markClean();
        }
      } catch (err: unknown) {
        setAutosaveStatus("error");
        toast.error(err instanceof Error ? err.message : "Autosave failed");
      }
    },
    [props.formId, setAutosaveStatus, markClean, acknowledgePasswordSaved],
  );

  React.useEffect(() => {
    if (!isDirty) return;
    saveRef.current(debouncedSnapshot);
  }, [debouncedSnapshot, isDirty]);

  // Leaving right after a change must not lose it.
  React.useEffect(
    () => () => {
      const last = useBuilderStore.getState();
      if (last.isDirty && last.formId === props.formId) void saveRef.current(last);
    },
    [props.formId],
  );

  useKeyboardShortcuts([
    { key: "z", meta: true, handler: () => undo() },
    { key: "z", meta: true, shift: true, handler: () => redo() },
    {
      key: "s",
      meta: true,
      allowInInput: true,
      handler: () => {
        if (isDirty) saveRef.current(snapshot);
        toast.success("Saved");
      },
    },
    {
      key: "Backspace",
      handler: () => {
        if (view === "set" && selectedFieldId) deleteField(selectedFieldId);
      },
    },
    {
      key: "Delete",
      handler: () => {
        if (view === "set" && selectedFieldId) deleteField(selectedFieldId);
      },
    },
    {
      key: "Escape",
      allowInInput: true,
      handler: () => {
        if (trying) {
          setTrying(false);
          return;
        }
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement.tagName !== "BODY"
        ) {
          (document.activeElement as HTMLElement).blur();
        }
        selectField(null);
      },
    },
  ]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      if (isDirty) await saveRef.current(snapshot);
      const res = await fetch(`/api/forms/${props.formId}/publish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish");
      setStatus("published");
      setShareOpen(true);
      toast.success("Form published");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to publish");
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch(`/api/forms/${props.formId}/unpublish`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to unpublish");
      }
      setStatus("draft");
      toast.success("Form unpublished");
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to unpublish");
    } finally {
      setPublishing(false);
    }
  };

  const [origin, setOrigin] = React.useState("");
  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const publicUrl = origin ? `${origin}/f/${slug}` : `/f/${slug}`;

  return (
    <div className="flex h-dvh min-h-0 flex-col">
      <BuilderHeader
        title={title}
        onTitleChange={setTitle}
        published={status === "published"}
        view={view}
        onViewChange={setView}
        answerCount={answerCount}
        trying={trying}
        onTryingChange={setTrying}
        autosave={{ status: autosaveStatus, lastSavedAt, isDirty }}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={undo}
        onRedo={redo}
        onShare={() => setShareOpen(true)}
        onEmbed={() => setEmbedOpen(true)}
        onSchema={() => setSchemaOpen(true)}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
      />

      <main className="min-h-0 flex-1">
        {trying ? (
          <FormPreview />
        ) : view === "set" ? (
          <SettingTable
            className="h-full px-3 pb-3 sm:px-5 sm:pb-5"
            press={
              <Press
                published={status === "published"}
                busy={publishing}
                onPublish={handlePublish}
                onUnpublish={handleUnpublish}
                onShare={() => setShareOpen(true)}
                url={publicUrl}
              />
            }
          />
        ) : view === "rules" ? (
          <div className="h-full px-3 pb-3 sm:px-5 sm:pb-5">
            <RulesRoute />
          </div>
        ) : (
          <div className="h-full overflow-y-auto px-3 pt-1 pb-8 sm:px-5">
            {view === "answers" && (
              <AnswersPanel
                formId={props.formId}
                newCount={newAnswers}
                onCounted={onAnswersCounted}
              />
            )}
            {view === "numbers" && <AnalyticsPanel formId={props.formId} />}
            {view === "settings" && <SettingsPanel />}
          </div>
        )}
      </main>

      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        url={publicUrl}
        published={status === "published"}
      />
      <EmbedDialog
        open={embedOpen}
        onOpenChange={setEmbedOpen}
        url={publicUrl}
      />
      <SchemaDialog
        open={schemaOpen}
        onOpenChange={setSchemaOpen}
        snapshot={{
          title: snapshot.title,
          description: snapshot.description,
          fields: snapshot.fields,
          settings: snapshot.settings,
          theme: snapshot.theme,
        }}
        onImport={(s) => importSchema(s)}
      />
    </div>
  );
}

function ShareDialog({
  open,
  onOpenChange,
  url,
  published,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  url: string;
  published: boolean;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Share your form"
      description={
        published
          ? "Anyone with this link can view and submit your form."
          : "Publish your form to get a shareable link."
      }
    >
      <div className="flex items-center gap-2">
        <Input
          value={url}
          readOnly
          aria-label="Form link"
          className="min-w-0 flex-1"
        />
        <CopyButton value={url} />
      </div>
      {published && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className={buttonClass({ variant: "primary" })}
        >
          <ExternalLink />
          Open form in new tab
        </a>
      )}
    </Modal>
  );
}

function EmbedDialog({
  open,
  onOpenChange,
  url,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  url: string;
}) {
  const snippet = `<iframe src="${url}" width="100%" height="700" frameborder="0" style="border:0; max-width: 720px;"></iframe>`;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Embed this form"
      description="Copy and paste this snippet into your website."
    >
      <div className="flex items-start gap-2">
        <Textarea
          value={snippet}
          readOnly
          rows={4}
          aria-label="Embed code"
          className="min-w-0 flex-1 font-mono text-sm"
        />
        <CopyButton value={snippet} />
      </div>
      <p className="text-sm text-muted">
        Tip: For dynamic prefill, append query params to the iframe src, e.g.{" "}
        <code className="rounded-md bg-hover px-1.5 py-0.5 font-mono text-ink">
          ?name=Jai&utm_source=blog
        </code>
      </p>
    </Modal>
  );
}

function SchemaDialog({
  open,
  onOpenChange,
  snapshot,
  onImport,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  snapshot: {
    title: string;
    description: string;
    fields: FormFieldDef[];
    settings: FormSettings;
    theme: FormTheme;
  };
  onImport: (s: {
    title?: string;
    description?: string;
    settings?: FormSettings;
    theme?: FormTheme;
    fields?: FormFieldDef[];
  }) => void;
}) {
  const [text, setText] = React.useState("");

  React.useEffect(() => {
    if (open) {
      setText(JSON.stringify(snapshot, null, 2));
    }
  }, [open, snapshot]);

  const handleImport = () => {
    try {
      const parsed = JSON.parse(text);
      if (parsed.fields && !Array.isArray(parsed.fields)) {
        throw new Error("`fields` must be an array.");
      }
      onImport(parsed);
      toast.success("Schema imported");
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid JSON");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${snapshot.title || "form"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Schema"
      description="Export your form as JSON, or paste a schema to import."
    >
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={14}
        aria-label="Form schema"
        spellCheck={false}
        className="max-h-[55dvh] font-mono text-sm"
      />
      <ModalActions>
        <Button onClick={handleDownload}>
          <Download />
          Download
        </Button>
        <Button variant="primary" onClick={handleImport}>
          <Upload />
          Import
        </Button>
      </ModalActions>
    </Modal>
  );
}
