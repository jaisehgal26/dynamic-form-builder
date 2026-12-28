import { Star } from "lucide-react";
import { Shop } from "@/components/shop/shop";
import type { QuestionAnalytics } from "@/types/response";
import { cn, truncate } from "@/lib/utils";
import { ChoiceDistributionChart } from "./charts";

const count = (n: number) => n.toLocaleString("en-US");

/** What people answered to one question. */
export function QuestionNumbers({ q }: { q: QuestionAnalytics }) {
  const skipped = q.emptyCount > 0 ? `, ${count(q.emptyCount)} left it empty` : "";
  const heading = (
    <>
      <h3 className="display text-xl leading-snug wrap-anywhere">{q.label}</h3>
      <p className="mt-1 text-sm text-muted">
        {count(q.answeredCount)} answered{skipped}
      </p>
    </>
  );
  const box = "mb-5 break-inside-avoid";

  if (typeof q.ratingAverage === "number") {
    const max = q.ratingMax ?? 5;
    return (
      <Shop className={cn(box, "rounded-card bg-(--shop-drawer) p-6")}>
        {heading}
        <p className="display mt-4 text-7xl">{q.ratingAverage.toFixed(1)}</p>
        <p className="mt-3 flex flex-wrap gap-1 text-brass">
          {Array.from({ length: max }, (_, i) => (
            <Star
              key={i}
              className={i < Math.round(q.ratingAverage!) ? "size-5" : "size-5 opacity-30"}
              fill="currentColor"
              strokeWidth={0}
              aria-hidden
            />
          ))}
          <span className="sr-only">out of {max}</span>
        </p>
      </Shop>
    );
  }

  return (
    <section className={cn(box, "card gap-0 p-6")}>
      {heading}
      {q.choiceDistribution && q.choiceDistribution.length > 0 && (
        <div className="mt-4">
          <ChoiceDistributionChart data={q.choiceDistribution} />
        </div>
      )}
      {typeof q.npsScore === "number" && q.npsBreakdown && (
        <Recommend score={q.npsScore} breakdown={q.npsBreakdown} />
      )}
      {q.topWords && q.topWords.length > 0 && <Words words={q.topWords} />}
      {q.recentAnswers && q.recentAnswers.length > 0 && (
        <>
          <h4 className="mt-5 text-sm text-muted">Latest</h4>
          <ul className="mt-1 divide-y divide-line">
            {q.recentAnswers.map((a, i) => (
              <li key={i} className="py-2 text-sm wrap-anywhere">
                {truncate(a, 200)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Recommend({
  score,
  breakdown,
}: {
  score: number;
  breakdown: NonNullable<QuestionAnalytics["npsBreakdown"]>;
}) {
  const groups = [
    { label: "Would recommend (9–10)", n: breakdown.promoters, color: "bg-success" },
    { label: "In between (7–8)", n: breakdown.passives, color: "bg-[#c9a363]" },
    { label: "Would not (0–6)", n: breakdown.detractors, color: "bg-danger" },
  ];
  return (
    <>
      <p className="display mt-4 text-7xl">{score}</p>
      <p className="mt-1 text-sm text-muted">Score from −100 to 100 (NPS)</p>
      <div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {groups.map((g) => g.n > 0 && <span key={g.label} className={g.color} style={{ flex: g.n }} />)}
      </div>
      <ul className="mt-3 grid gap-1 text-sm">
        {groups.map((g) => (
          <li key={g.label} className="flex items-center gap-2">
            <span className={cn("size-2 rounded-full", g.color)} aria-hidden />
            {g.label}
            <span className="ml-auto font-medium tabular-nums">{count(g.n)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The words that come back the most, larger the more often they do. */
function Words({ words }: { words: { word: string; count: number }[] }) {
  const most = Math.max(...words.map((w) => w.count));
  return (
    <ul className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1" aria-label="Words that repeat">
      {words.map((w) => (
        <li
          key={w.word}
          className="display text-primary-text"
          style={{ fontSize: `${1 + (w.count / most) * 0.9}rem` }}
          title={`${w.count} times`}
        >
          {w.word}
          <span className="sr-only"> {w.count} times</span>
        </li>
      ))}
    </ul>
  );
}
