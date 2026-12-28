import type { FunnelSummary } from "@/lib/analytics";
import type { AnalyticsSummary } from "@/types/response";
import { cn } from "@/lib/utils";

/** Everyone who opened the form, and how many were still there at each point. */
export function WherePeopleStop({
  analytics,
  funnel,
  className,
}: {
  analytics: AnalyticsSummary;
  funnel: FunnelSummary;
  className?: string;
}) {
  const { totalViews, totalStarts, totalSubmissions, completionRate } = analytics;
  const steps = [
    { label: "Opened", count: totalViews },
    { label: "Started", count: totalStarts },
    ...(funnel.steps.length > 1
      ? funnel.steps.slice(1).map((s) => ({ label: `Page ${s.step}`, count: s.views }))
      : []),
    { label: "Sent", count: totalSubmissions },
  ];
  // Some browsers block the visit counter. Whoever sent it did open it, so nobody is missing earlier on.
  const points = steps.map((p, i) => ({
    ...p,
    count: Math.max(...steps.slice(i).map((later) => later.count)),
  }));
  const most = Math.max(1, ...points.map((p) => p.count));
  const drops = points.slice(1).map((p, i) => points[i].count - p.count);
  const worst = drops.indexOf(Math.max(...drops));
  const x = (i: number) => (i / (points.length - 1)) * 100;
  const y = (count: number) => 100 - (count / most) * 100;

  return (
    <section className={cn("card gap-0 p-6", className)}>
      <h2 className="display text-2xl sm:text-3xl">Where people stop</h2>
      <p className="mt-1.5 text-muted">
        {points[0].count.toLocaleString("en-US")} opened it, {totalSubmissions.toLocaleString("en-US")}{" "}
        sent it. Of those who start, {completionRate}% finish.
      </p>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="mt-6 h-44 w-full rounded-lg bg-hover sm:h-56"
        aria-hidden
      >
        {points.slice(1).map((p, i) => (
          <path
            key={p.label}
            d={`M${x(i)} 100V${y(points[i].count)}L${x(i + 1)} ${y(p.count)}V100z`}
            className={
              i === worst && drops[worst] > 0 ? "fill-[#c9a363]" : "fill-[light-dark(#1d3fb5,#3966da)]"
            }
          />
        ))}
        {points.slice(1, -1).map((p, i) => (
          <path
            key={p.label}
            d={`M${x(i + 1)} 0V100`}
            className="stroke-surface"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <ol className="relative mt-3 h-11 text-sm">
        {points.map((p, i) => (
          <li
            key={p.label}
            className={cn(
              "absolute top-0 whitespace-nowrap",
              i === points.length - 1
                ? "right-0 text-right"
                : i > 0 && "-translate-x-1/2 text-center",
            )}
            style={i < points.length - 1 ? { left: `${x(i)}%` } : undefined}
          >
            {/* With many pages, phones only have room for the numbers. */}
            <span
              className={cn(
                "block text-muted",
                points.length > 5 && i > 0 && i < points.length - 1 && "max-sm:hidden",
              )}
            >
              {p.label}
            </span>
            <span className="font-medium tabular-nums">{p.count.toLocaleString("en-US")}</span>
          </li>
        ))}
      </ol>
      {drops[worst] > 0 && (
        <p className="mt-4 text-sm">
          Most people leave between <strong className="font-semibold">{points[worst].label}</strong>{" "}
          and <strong className="font-semibold">{points[worst + 1].label}</strong>:{" "}
          {drops[worst].toLocaleString("en-US")} of {points[worst].count.toLocaleString("en-US")}.
        </p>
      )}
    </section>
  );
}
