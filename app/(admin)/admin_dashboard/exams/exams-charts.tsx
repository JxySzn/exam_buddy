"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

type ChartDatum = Record<string, string | number>;

const examsPerMonthConfig = {
  exams: { label: "Exams", color: "var(--chart-1)" },
} satisfies ChartConfig;

const scoreDistributionConfig = {
  students: { label: "Attempts", color: "var(--chart-2)" },
} satisfies ChartConfig;

const attemptOutcomeConfig = {
  submitted: { label: "Submitted", color: "var(--chart-3)" },
  autoSubmitted: { label: "Auto-submitted", color: "var(--chart-5)" },
  inProgress: { label: "In progress", color: "var(--chart-2)" },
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

export function ExamsPerMonthChart({ data }: { data: ChartDatum[] }) {
  if (!hasData(data, "exams")) return <EmptyChart />;

  return (
    <ChartContainer config={examsPerMonthConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="exams" fill="var(--color-exams)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function ScoreDistributionChart({ data }: { data: ChartDatum[] }) {
  if (!hasData(data, "students")) return <EmptyChart />;

  return (
    <ChartContainer config={scoreDistributionConfig} className="aspect-auto h-64 w-full">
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

export function AttemptOutcomeChart({ data }: { data: ChartDatum[] }) {
  const visible = data.filter((entry) => Number(entry.value) > 0);
  if (visible.length === 0) return <EmptyChart />;

  return (
    <ChartContainer config={attemptOutcomeConfig} className="aspect-auto h-64 w-full">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
        <Pie data={visible} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} strokeWidth={2}>
          {visible.map((entry) => (
            <Cell key={entry.name as string} fill={`var(--color-${entry.name})`} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="name" />} />
      </PieChart>
    </ChartContainer>
  );
}
