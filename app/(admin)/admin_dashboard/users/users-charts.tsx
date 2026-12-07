"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

type SignupDatum = { month: string; users: number };
type RoleDatum = { name: string; value: number };

const signupsConfig = {
  users: { label: "New users", color: "var(--chart-1)" },
} satisfies ChartConfig;

const roleConfig = {
  admins: { label: "Admins", color: "var(--chart-1)" },
  students: { label: "Students", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function UserGrowthChart({ data }: { data: SignupDatum[] }) {
  return (
    <ChartContainer config={signupsConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={32}
          allowDecimals={false}
        />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Bar dataKey="users" fill="var(--color-users)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function RoleDistributionChart({ data }: { data: RoleDatum[] }) {
  return (
    <ChartContainer config={roleConfig} className="aspect-auto h-64 w-full">
      <PieChart accessibilityLayer>
        <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={85}
          strokeWidth={2}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={`var(--color-${entry.name})`} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="name" />} />
      </PieChart>
    </ChartContainer>
  );
}
