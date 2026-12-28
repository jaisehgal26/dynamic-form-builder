"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { Autosave } from "@/components/builder/builder-header";
import { FormPreview } from "@/components/builder/form-preview";
import { Press } from "@/components/builder/press";
import { SettingTable } from "@/components/builder/setting-table";
import { Button, buttonClass } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { BuilderStart, useBuilderStore, type BuilderData } from "@/stores/use-builder-store";
import { DEFAULT_ACCESS_STATE, DEMO_SETTINGS, DEMO_THEME, createDemoFields } from "./demo-data";

const EXAMPLE: BuilderData = {
  formId: "demo-form",
  title: "Customer onboarding",
  description: "Tell us a bit about your team so we can tailor your setup.",
  status: "draft",
  slug: "customer-onboarding",
  fields: createDemoFields(),
  settings: DEMO_SETTINGS,
  theme: DEMO_THEME,
  access: DEFAULT_ACCESS_STATE,
};

interface LandingDemoAppProps {
  session: boolean;
  dashboardHref: string;
}

/** The real builder with an example form. Nothing leaves the page. */
export function LandingDemoApp(props: LandingDemoAppProps) {
  return (
    <BuilderStart data={EXAMPLE}>
      <DemoApp {...props} />
    </BuilderStart>
  );
}

function DemoApp({ session, dashboardHref }: LandingDemoAppProps) {
  const init = useBuilderStore((s) => s.init);
  const fields = useBuilderStore((s) => s.fields);
  const title = useBuilderStore((s) => s.title);
  const status = useBuilderStore((s) => s.status);
  const setStatus = useBuilderStore((s) => s.setStatus);
  const isDirty = useBuilderStore((s) => s.isDirty);
  const markClean = useBuilderStore((s) => s.markClean);
  const setAutosaveStatus = useBuilderStore((s) => s.setAutosaveStatus);
  const autosaveStatus = useBuilderStore((s) => s.autosaveStatus);
  const lastSavedAt = useBuilderStore((s) => s.lastSavedAt);
  const [trying, setTrying] = React.useState(false);
  const [printed, setPrinted] = React.useState(false);

  React.useLayoutEffect(() => {
    init(EXAMPLE);
  }, [init]);

  React.useEffect(() => {
    if (!isDirty) return;
    setAutosaveStatus("saving");
    const timer = window.setTimeout(() => {
      markClean();
      setAutosaveStatus("saved", Date.now());
    }, 700);
    return () => window.clearTimeout(timer);
  }, [fields, title, isDirty, markClean, setAutosaveStatus]);

  return (
    <div data-theme="royal" data-mode="light" className="desk rounded-card p-3 sm:p-4">
      <div className="mb-3 flex min-h-10 items-center gap-2 px-1">
        <p className="display mr-auto truncate text-xl">{title || "Untitled form"}</p>
        <Autosave status={autosaveStatus} lastSavedAt={lastSavedAt} isDirty={isDirty} />
        <Button onClick={() => setTrying(!trying)}>
          {trying ? <ArrowLeft /> : <Play />}
          {trying ? "Back to editor" : "Try it"}
        </Button>
      </div>
      <div className="h-[44rem] max-h-[85svh]">
        {trying ? (
          <FormPreview />
        ) : (
          <SettingTable
            className="h-full"
            press={
              <Press
                published={status === "published"}
                busy={false}
                onPublish={() => {
                  setStatus("published");
                  setPrinted(true);
                }}
                onUnpublish={() => setStatus("draft")}
                onShare={() => setPrinted(true)}
              />
            }
          />
        )}
      </div>
      <Modal
        open={printed}
        onOpenChange={setPrinted}
        title="That is how it prints"
        description="This one is only an example. In your own shop it would be live now, with a link to send."
      >
        <Link href={dashboardHref} className={buttonClass({ variant: "primary" })}>
          {session ? "Open your forms" : "Create a free account"}
          <ArrowRight />
        </Link>
      </Modal>
    </div>
  );
}
