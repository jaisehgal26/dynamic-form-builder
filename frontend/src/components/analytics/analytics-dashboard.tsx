"use client";

import * as React from "react";
import { Activity } from "lucide-react";
import { Shop } from "@/components/shop/shop";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import type { AnalyticsSummary } from "@/types/response";
import type { FunnelSummary, InteractionInsights } from "@/lib/analytics";
import { toast } from "@/lib/toast";
import { cn, formatDuration } from "@/lib/utils";
import { ResponsesByDayChart } from "./charts";
import { QuestionNumbers } from "./question-numbers";
import { WherePeopleStop } from "./where-people-stop";

type Range = "all" | "today" | "7d" | "30d";

const RANGES: { value: Range; label: string }[] = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

async function getReport<T>(formId: string, path: string, range: Range) {
  const res = await fetch(`/api/forms/${formId}/${path}?range=${range}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to load analytics");
  return data as T;
}

/** All time starts at the first response, not at years of empty days. */
function fromFirstResponse(days: AnalyticsSummary["responsesByDay"]) {
  const first = days.findIndex((day) => day.count > 0);
  return days.slice(Math.max(0, Math.min(first, days.length - 14)));
}

interface AnalyticsDashboardProps {
  formId: string;
  /** Loaded for the last 30 days, which is where the date range starts. */
  initialAnalytics: AnalyticsSummary;
  initialFunnel: FunnelSummary;
  initialInsights: InteractionInsights;
}

export function AnalyticsDashboard({
  formId,
  initialAnalytics,
  initialFunnel,
  initialInsights,
}: AnalyticsDashboardProps) {
  const [range, setRange] = React.useState<Range>("30d");
  const [analytics, setAnalytics] = React.useState(initialAnalytics);
  const [funnel, setFunnel] = React.useState(initialFunnel);
  const [insights, setInsights] = React.useState(initialInsights);
  // The range whose numbers are on screen, and a count of the requests made.
  const shown = React.useRef<Range>("30d");
  const request = React.useRef(0);
  const [loading, setLoading] = React.useState(false);

  const refetch = React.useCallback(
    async (next: Range) => {
      const id = ++request.current;
      setRange(next);
      setLoading(true);
      try {
        const [summary, steps, interactions] = await Promise.all([
          getReport<AnalyticsSummary>(formId, "analytics", next),
          getReport<FunnelSummary>(formId, "analytics/funnel", next),
          getReport<InteractionInsights>(
            formId,
            "analytics/interactions",
            next,
          ),
        ]);
        // A newer choice is on its way: its numbers win.
        if (request.current !== id) return;
        shown.current = next;
        setAnalytics(summary);
        setFunnel(steps);
        setInsights(interactions);
      } catch (err: unknown) {
        if (request.current !== id) return;
        setRange(shown.current);
        toast.error(
          err instanceof Error ? err.message : "Failed to load analytics",
        );
      } finally {
        if (request.current === id) setLoading(false);
      }
    },
    [formId],
  );

  const noData = analytics.totalViews === 0 && analytics.totalSubmissions === 0;

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5">
      <div className="flex justify-end">
        <Select
          className="w-40!"
          aria-label="Date range"
          value={range}
          options={RANGES}
          onValueChange={(next) => void refetch(next)}
        />
      </div>

      {noData ? (
        <div className="card">
          <EmptyState
            icon={Activity}
            title="Nobody has opened it in these days"
            description="Share the form. Who opens it, where they stop and what they answer shows up here."
          />
        </div>
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 gap-5 transition-opacity",
            loading && "opacity-60",
          )}
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <WherePeopleStop analytics={analytics} funnel={funnel} />
            <TimeTaken analytics={analytics} insights={insights} />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <Card title="Sent, day by day">
              {analytics.responsesByDay.some((day) => day.count > 0) ? (
                <ResponsesByDayChart
                  data={fromFirstResponse(analytics.responsesByDay)}
                />
              ) : (
                <p className="py-10 text-center text-sm text-muted">
                  Nobody has sent it in these days.
                </p>
              )}
            </Card>
            <SlowSpots insights={insights} />
          </div>
          {analytics.questions.length > 0 && (
            <section>
              <h2 className="display mt-4 mb-4 text-3xl">What they answered</h2>
              <div className="gap-5 md:columns-2 xl:columns-3">
                {analytics.questions.map((q) => (
                  <QuestionNumbers key={q.fieldId} q={q} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function TimeTaken({
  analytics,
  insights,
}: {
  analytics: AnalyticsSummary;
  insights: InteractionInsights;
}) {
  const pages = insights.avgTimePerStepSeconds;
  return (
    <Shop className="flex flex-col rounded-card bg-(--shop-case) p-6">
      <h2 className="display text-xl">Time it takes</h2>
      <p className="display mt-3 text-6xl">
        {analytics.avgCompletionSeconds
          ? formatDuration(analytics.avgCompletionSeconds)
          : "–"}
      </p>
      <p className="mt-3 text-sm text-muted">
        {analytics.avgCompletionSeconds
          ? "From opening it to sending it, on average."
          : "No times recorded yet."}
      </p>
      {pages.length > 1 && (
        <dl className="mt-auto grid gap-1.5 pt-6 text-sm">
          {pages.map((s) => (
            <div key={s.step} className="flex justify-between gap-3">
              <dt className="text-muted">Page {s.step}</dt>
              <dd className="font-medium tabular-nums">
                {formatDuration(s.avgSeconds)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Shop>
  );
}

const times = (n: number, one: string, many: string) =>
  `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

function SlowSpots({ insights }: { insights: InteractionInsights }) {
  const { mostInteractedField, mostErroredField, worstStep } = insights;
  const spots = [
    mostErroredField && {
      title: mostErroredField.label,
      note: `Gets the most mistakes: ${mostErroredField.count.toLocaleString("en-US")}`,
    },
    mostInteractedField && {
      title: mostInteractedField.label,
      note: `Touched the most: ${times(mostInteractedField.count, "time", "times")}`,
    },
    worstStep && {
      title: `Page ${worstStep.step}`,
      note: `${times(worstStep.dropOffs, "person", "people")} left here`,
    },
  ].filter((spot) => spot !== null);

  return (
    <Card title="Where they slow down">
      {spots.length === 0 ? (
        <p className="text-sm text-muted">Nothing stands out yet.</p>
      ) : (
        <ul className="grid gap-4">
          {spots.map((spot) => (
            <li key={spot.note} className="min-w-0">
              <p className="font-medium wrap-anywhere">{spot.title}</p>
              <p className="mt-0.5 text-sm text-muted">{spot.note}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
