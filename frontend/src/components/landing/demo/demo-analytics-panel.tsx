import { QuestionNumbers } from "@/components/analytics/question-numbers";
import { WherePeopleStop } from "@/components/analytics/where-people-stop";
import { DEMO_ANALYTICS, DEMO_FUNNEL } from "./demo-data";

export function DemoAnalyticsPanel() {
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <WherePeopleStop analytics={DEMO_ANALYTICS} funnel={DEMO_FUNNEL} className="mb-5" />
      <div className="gap-5 sm:columns-2">
        {DEMO_ANALYTICS.questions.map((q) => (
          <QuestionNumbers key={q.fieldId} q={q} />
        ))}
      </div>
    </div>
  );
}
