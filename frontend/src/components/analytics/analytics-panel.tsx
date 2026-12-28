"use client";

import * as React from "react";
import type { AnalyticsSummary } from "@/types/response";
import type { FunnelSummary, InteractionInsights } from "@/lib/analytics";
import { PanelMessage } from "@/components/ui/loading";
import { AnalyticsDashboard } from "./analytics-dashboard";

/** Loads the last 30 days each time it is opened. */
export function AnalyticsPanel({ formId }: { formId: string }) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<{
    analytics: AnalyticsSummary;
    funnel: FunnelSummary;
    insights: InteractionInsights;
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [analyticsRes, funnelRes, insightsRes] =
          await Promise.all([
            fetch(`/api/forms/${formId}/analytics?range=30d`),
            fetch(`/api/forms/${formId}/analytics/funnel?range=30d`),
            fetch(`/api/forms/${formId}/analytics/interactions?range=30d`),
          ]);
        const analyticsData = await analyticsRes.json();
        const funnelData = await funnelRes.json();
        const insightsData = await insightsRes.json();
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
  }, [formId]);

  if (loading) return <PanelMessage />;
  if (error || !data) {
    return <PanelMessage error={error ?? "Failed to load analytics"} />;
  }

  return (
    <AnalyticsDashboard
      formId={formId}
      initialAnalytics={data.analytics}
      initialFunnel={data.funnel}
      initialInsights={data.insights}
    />
  );
}
