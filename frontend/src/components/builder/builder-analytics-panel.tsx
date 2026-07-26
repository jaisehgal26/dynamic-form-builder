"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { AnalyticsDashboard } from "@/components/analytics/analytics-dashboard";
import type { AnalyticsSummary } from "@/types/response";
import type { FunnelSummary, InteractionInsights } from "@/lib/analytics";

interface BuilderAnalyticsPanelProps {
  formId: string;
  active: boolean;
}

export function BuilderAnalyticsPanel({
  formId,
  active,
}: BuilderAnalyticsPanelProps) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<{
    formTitle: string;
    analytics: AnalyticsSummary;
    funnel: FunnelSummary;
    insights: InteractionInsights;
  } | null>(null);

  React.useEffect(() => {
    if (!active) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [formRes, analyticsRes, funnelRes, insightsRes] =
          await Promise.all([
            fetch(`/api/forms/${formId}`),
            fetch(`/api/forms/${formId}/analytics?range=30d`),
            fetch(`/api/forms/${formId}/analytics/funnel?range=30d`),
            fetch(`/api/forms/${formId}/analytics/interactions?range=30d`),
          ]);
        const formData = await formRes.json();
        const analyticsData = await analyticsRes.json();
        const funnelData = await funnelRes.json();
        const insightsData = await insightsRes.json();
        if (!formRes.ok) throw new Error(formData.error || "Failed to load form");
        if (!analyticsRes.ok) {
          throw new Error(analyticsData.error || "Failed to load analytics");
        }
        if (!funnelRes.ok) {
          throw new Error(funnelData.error || "Failed to load funnel");
        }
        if (!insightsRes.ok) {
          throw new Error(insightsData.error || "Failed to load insights");
        }
        if (cancelled) return;
        setData({
          formTitle: formData.form.title,
          analytics: analyticsData,
          funnel: funnelData,
          insights: insightsData,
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
        {error ?? "Failed to load analytics"}
      </div>
    );
  }

  return (
    <AnalyticsDashboard
      formId={formId}
      formTitle={data.formTitle}
      initialAnalytics={data.analytics}
      initialFunnel={data.funnel}
      initialInsights={data.insights}
      embedded
    />
  );
}
