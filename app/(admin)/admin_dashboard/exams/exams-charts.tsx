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
  students: { label: "Students", color: "var(--chart-2)" },
} satisfies ChartConfig;

const passRateConfig = {
  passed: { label: "Passed", color: "var(--chart-3)" },
  failed: { label: "Failed", color: "var(--chart-5)" },
} satisfies ChartConfig;

export function ExamsPerMonthChart({ data }: { data: ChartDatum[] }) {
  return (
    <ChartContainer config={examsPerMonthConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="exams" fill="var(--color-exams)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function ScoreDistributionChart({ data }: { data: ChartDatum[] }) {
  return (
    <ChartContainer config={scoreDistributionConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="range" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="students" fill="var(--color-students)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function PassRateChart({ data }: { data: ChartDatum[] }) {
  return (
    <ChartContainer config={passRateConfig} className="aspect-auto h-64 w-full">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} strokeWidth={2}>
          {data.map((entry) => (
            <Cell key={entry.name as string} fill={`var(--color-${entry.name})`} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="name" />} />
      </PieChart>
    </ChartContainer>
  );
}
