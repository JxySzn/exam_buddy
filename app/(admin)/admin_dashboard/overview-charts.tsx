"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

type ChartDatum = Record<string, string | number>;

const submissionsPerMonthConfig = {
  submissions: { label: "Submissions", color: "var(--chart-1)" },
} satisfies ChartConfig;

const scoreDistributionConfig = {
  students: { label: "Attempts", color: "var(--chart-2)" },
} satisfies ChartConfig;

function hasData(data: ChartDatum[], key: string) {
  return data.some((entry) => Number(entry[key]) > 0);
}

function EmptyChart() {
  return (
    <div className="text-muted-foreground flex h-64 items-center justify-center rounded-lg border border-dashed text-sm">
      No data yet
    </div>
  );
}

export function SubmissionsPerMonthChart({
  data,
}: {
  data: { month: string; submissions: number }[];
}) {
  if (!hasData(data, "submissions")) return <EmptyChart />;

  return (
    <ChartContainer
      config={submissionsPerMonthConfig}
      className="aspect-auto h-64 w-full"
    >
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="submissions" fill="var(--color-submissions)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function ScoreDistributionChart({
  data,
}: {
  data: { range: string; students: number }[];
}) {
  if (!hasData(data, "students")) return <EmptyChart />;

  return (
    <ChartContainer
      config={scoreDistributionConfig}
      className="aspect-auto h-64 w-full"
    >
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="range" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="students" fill="var(--color-students)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
