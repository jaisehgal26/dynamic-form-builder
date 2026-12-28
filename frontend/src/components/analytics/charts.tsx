import { Chart } from "@jaisehgal26/ui-kit/react";

const day = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function ResponsesByDayChart({
  data,
}: {
  data: { date: string; count: number }[];
}) {
  return (
    <Chart
      type="line"
      label="Responses by day"
      labels={data.map((d) => day.format(new Date(d.date)))}
      series={[{ name: "Responses", values: data.map((d) => d.count) }]}
      shape="smooth"
      area
      height="15rem"
    />
  );
}

export function ChoiceDistributionChart({
  data,
}: {
  data: { label: string; count: number }[];
}) {
  return (
    <Chart
      type="rows"
      label="Answers by choice"
      rows={data.map((d) => ({ name: d.label, value: d.count }))}
    />
  );
}
