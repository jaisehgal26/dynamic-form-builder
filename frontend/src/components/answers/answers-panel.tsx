"use client";

import * as React from "react";
import { PanelMessage } from "@/components/ui/loading";
import type { FormFieldDef } from "@/types/form";
import { Answers, type Answer } from "./answers";

interface AnswersPanelProps {
  formId: string;
  /** How many came in since they were last opened here. */
  newCount: number;
  onCounted: (total: number, opened?: boolean) => void;
}

/** Loads the first page of answers each time it is opened. */
export function AnswersPanel({ formId, newCount, onCounted }: AnswersPanelProps) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<{
    fields: FormFieldDef[];
    collectEmail: boolean;
    responses: Answer[];
    total: number;
  } | null>(null);

  React.useEffect(() => {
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
          throw new Error(responsesData.error || "Failed to load answers");
        }
        if (cancelled) return;
        onCounted(responsesData.total, true);
        setData({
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
  }, [formId, onCounted]);

  if (loading) return <PanelMessage />;
  if (error || !data) {
    return <PanelMessage error={error ?? "Failed to load answers"} />;
  }

  return (
    <Answers
      formId={formId}
      fields={data.fields}
      collectEmail={data.collectEmail}
      initialResponses={data.responses}
      initialTotal={data.total}
      newCount={newCount}
      onCounted={onCounted}
    />
  );
}
