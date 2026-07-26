"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { ResponsesClient } from "@/components/dashboard/responses-client";
import type { FormFieldDef } from "@/types/form";

const PAGE_SIZE = 50;

interface BuilderResponsesPanelProps {
  formId: string;
  active: boolean;
}

export function BuilderResponsesPanel({
  formId,
  active,
}: BuilderResponsesPanelProps) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<{
    formTitle: string;
    fields: FormFieldDef[];
    collectEmail: boolean;
    responses: Array<{
      id: string;
      respondentEmail: string | null;
      answers: Record<string, unknown>;
      metadata: Record<string, unknown>;
      startedAt: number | null;
      submittedAt: number;
      completionTimeSeconds: number | null;
    }>;
    total: number;
  } | null>(null);

  const loadedRef = React.useRef(false);

  React.useEffect(() => {
    if (!active || loadedRef.current) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [formRes, responsesRes] = await Promise.all([
          fetch(`/api/forms/${formId}`),
          fetch(`/api/forms/${formId}/responses?page=1`),
        ]);
        const formData = await formRes.json();
        const responsesData = await responsesRes.json();
        if (!formRes.ok) throw new Error(formData.error || "Failed to load form");
        if (!responsesRes.ok) {
          throw new Error(responsesData.error || "Failed to load responses");
        }
        if (cancelled) return;
        loadedRef.current = true;
        setData({
          formTitle: formData.form.title,
          fields: formData.form.fields,
          collectEmail: formData.form.collectEmail,
          responses: responsesData.responses,
          total: responsesData.total,
        });
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [active, formId]);

  if (!active) return null;

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-1 items-center justify-center py-24 text-sm text-muted-foreground">
        {error ?? "Failed to load responses"}
      </div>
    );
  }

  return (
    <ResponsesClient
      formId={formId}
      formTitle={data.formTitle}
      fields={data.fields}
      collectEmail={data.collectEmail}
      initialResponses={data.responses}
      initialTotal={data.total}
      pageSize={PAGE_SIZE}
      embedded
    />
  );
}
