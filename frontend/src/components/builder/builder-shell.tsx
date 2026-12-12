"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  ExternalLink,
  Loader2,
  Plus,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useBuilderStore } from "@/stores/use-builder-store";
import { useDebounce } from "@/hooks/use-debounce";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CopyButton } from "@/components/ui/copy-button";
import { FieldPalette } from "./field-palette";
import { BuilderQuestionsWorkspace } from "./builder-questions-workspace";
import { FormPreview } from "./form-preview";
import { SettingsPanel } from "./settings-panel";
import {
  BuilderHeader,
  type BuilderOverlay,
  type BuilderTab,
} from "./builder-header";
import { BuilderResponsesPanel } from "./builder-responses-panel";
import { BuilderAnalyticsPanel } from "./builder-analytics-panel";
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

export function BuilderShell(props: BuilderShellProps) {
  const router = useRouter();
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
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [tab, setTab] = React.useState<BuilderTab>("questions");
  const [overlay, setOverlay] = React.useState<BuilderOverlay>(null);

  React.useEffect(() => {
    init({
      formId: props.formId,
      title: props.title,
      description: props.description,
      status: props.status,
      slug: props.slug,
      fields: props.initialFields,
      settings: props.initialSettings,
      theme: props.initialTheme,
      access: {
        hasPassword: props.initialAccess.hasPassword,
        expiresAt: props.initialAccess.expiresAt,
        responseLimit: props.initialAccess.responseLimit,
        collectEmail: props.initialAccess.collectEmail,
        password: null,
        clearPassword: false,
      },
    });
  }, [
    init,
    props.formId,
    props.title,
    props.description,
    props.status,
    props.slug,
    props.initialFields,
    props.initialSettings,
    props.initialTheme,
    props.initialAccess.hasPassword,
    props.initialAccess.expiresAt,
    props.initialAccess.responseLimit,
    props.initialAccess.collectEmail,
  ]);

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
        if (selectedFieldId) deleteField(selectedFieldId);
      },
    },
    {
      key: "Delete",
      handler: () => {
        if (selectedFieldId) deleteField(selectedFieldId);
      },
    },
    {
      key: "Escape",
      allowInInput: true,
      handler: () => {
        if (overlay) {
          setOverlay(null);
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

  const showQuestionsChrome = tab === "questions" && overlay === null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <BuilderHeader
        title={title}
        onTitleChange={setTitle}
        status={status}
        tab={tab}
        onTabChange={setTab}
        overlay={overlay}
        onOverlayChange={setOverlay}
        autosaveStatus={autosaveStatus}
        lastSavedAt={lastSavedAt}
        isDirty={isDirty}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={undo}
        onRedo={redo}
        onShare={() => setShareOpen(true)}
        onEmbed={() => setEmbedOpen(true)}
        onSchema={() => setSchemaOpen(true)}
        publishing={publishing}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
      />

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {overlay === "preview" && (
          <div className="absolute inset-0 overflow-hidden">
            <FormPreview />
          </div>
        )}

        {overlay === "analytics" && (
          <div className="absolute inset-0 overflow-y-auto bg-muted/20 scrollbar-thin">
            <BuilderAnalyticsPanel formId={props.formId} active />
          </div>
        )}

        {overlay === null && tab === "questions" && (
          <div className="absolute inset-0 overflow-y-auto bg-[#f0ebf8] scrollbar-thin dark:bg-muted/15">
            <BuilderQuestionsWorkspace />
          </div>
        )}

        {overlay === null && tab === "responses" && (
          <div className="absolute inset-0 overflow-y-auto bg-background scrollbar-thin">
            <BuilderResponsesPanel formId={props.formId} active />
          </div>
        )}

        {overlay === null && tab === "settings" && (
          <div className="absolute inset-0 overflow-y-auto bg-muted/30 px-4 py-6 scrollbar-thin sm:px-6 sm:py-8">
            <SettingsPanel />
          </div>
        )}
      </div>

      {showQuestionsChrome && (
        <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
          <SheetTrigger asChild>
            <Button
              size="lg"
              className="fixed bottom-5 right-5 z-20 h-12 rounded-full px-5 shadow-lg lg:hidden"
              aria-label="Add field"
            >
              <Plus className="h-4 w-4" />
              Add question
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-72 overflow-y-auto bg-subtle/95 p-0 scrollbar-thin"
          >
            <SheetHeader>
              <SheetTitle>Add field</SheetTitle>
            </SheetHeader>
            <div
              className="px-3 pb-6"
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("button")) {
                  setTimeout(() => setPaletteOpen(false), 80);
                }
              }}
            >
              <FieldPalette />
            </div>
          </SheetContent>
        </Sheet>
      )}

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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share your form</DialogTitle>
          <DialogDescription>
            {published
              ? "Anyone with this link can view and submit your form."
              : "Publish your form to get a shareable link."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <Input
            value={url}
            readOnly
            className="h-10 min-w-0 flex-1 font-mono text-xs"
          />
          <CopyButton value={url} size="icon" />
        </div>
        {published && (
          <Button asChild variant="outline" className="w-full">
            <a href={url} target="_blank" rel="noreferrer noopener">
              <ExternalLink className="h-3.5 w-3.5" />
              Open form in new tab
            </a>
          </Button>
        )}
      </DialogContent>
    </Dialog>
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Embed this form</DialogTitle>
          <DialogDescription>
            Copy and paste this snippet into your website.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-2">
          <Textarea
            value={snippet}
            readOnly
            rows={3}
            className="min-w-0 flex-1 font-mono text-xs leading-relaxed"
          />
          <CopyButton value={snippet} size="icon" />
        </div>
        <p className="text-xs text-muted-foreground">
          Tip: For dynamic prefill, append query params to the iframe src — e.g.{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
            ?name=Jai&utm_source=blog
          </code>
        </p>
      </DialogContent>
    </Dialog>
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Schema</DialogTitle>
          <DialogDescription>
            Export your form as JSON, or paste a schema to import.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={14}
          className="max-h-[55vh] font-mono text-xs leading-relaxed"
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" />
            Download
          </Button>
          <Button onClick={handleImport}>
            <Upload className="h-3.5 w-3.5" />
            Import
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
