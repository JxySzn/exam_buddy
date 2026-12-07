import type { Metadata } from "next";
import { format } from "date-fns";
import { desc } from "drizzle-orm";
import {
  GraduationCap,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";

import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SidebarTrigger } from "@/components/ui/sidebar";

import { RoleDistributionChart, UserGrowthChart } from "./users-charts";
import { UsersTable, type AdminUserRow } from "./users-table";

export const metadata: Metadata = {
  title: "Users — exam_buddy admin",
  description: "Manage everyone with access to your workspace.",
};

function buildSignupSeries(dates: Date[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: format(date, "MMM"),
      users: 0,
    };
  });

  const buckets = new Map(months.map((entry) => [entry.key, entry]));

  for (const date of dates) {
    const bucket = buckets.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.users += 1;
  }

  return months.map(({ month, users: count }) => ({ month, users: count }));
}

export default async function AdminUsersPage() {
  const admin = await requireAdmin();

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  const now = new Date();
  const total = rows.length;
  const admins = rows.filter((row) => row.role === "admin").length;
  const students = total - admins;
  const newThisMonth = rows.filter((row) => {
    const created = row.createdAt;
    return (
      created.getFullYear() === now.getFullYear() &&
      created.getMonth() === now.getMonth()
    );
  }).length;

  const tableRows: AdminUserRow[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    joined: format(row.createdAt, "MMM d, yyyy"),
  }));

  const signupSeries = buildSignupSeries(rows.map((row) => row.createdAt));
  const roleDistribution = [
    { name: "admins", value: admins },
    { name: "students", value: students },
  ];

  const stats = [
    {
      label: "Total users",
      value: String(total),
      delta: "Across your workspace",
      icon: Users,
      iconClassName: "bg-brand/10 text-brand",
    },
    {
      label: "Admins",
      value: String(admins),
      delta: "Full access",
      icon: ShieldCheck,
      iconClassName: "bg-info/10 text-info",
    },
    {
      label: "Students",
      value: String(students),
      delta: "Standard access",
      icon: GraduationCap,
      iconClassName: "bg-success/10 text-success",
    },
    {
      label: "New this month",
      value: String(newThisMonth),
      delta: `In ${format(now, "MMMM")}`,
      icon: UserPlus,
      iconClassName: "bg-warning/10 text-warning",
    },
  ];

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-border flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <span className="bg-border h-4 w-px" />
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex items-center gap-2 text-sm"
        >
          <span>Dashboard</span>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium">Users</span>
        </nav>
      </header>

      <main className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-muted-foreground text-sm">
            Manage everyone with access to your workspace.
          </p>
        </div>

        <section
          aria-label="User metrics"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} size="sm">
                <CardHeader>
                  <CardDescription>{stat.label}</CardDescription>
                  <CardAction>
                    <span
                      className={`flex size-8 items-center justify-center rounded-md ${stat.iconClassName}`}
                    >
                      <Icon className="size-4" />
                    </span>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight">
                    {stat.value}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {stat.delta}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </section>

        <section aria-label="User charts" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>New users</CardTitle>
              <CardDescription>Signups over the last 6 months</CardDescription>
            </CardHeader>
            <CardContent>
              <UserGrowthChart data={signupSeries} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Role distribution</CardTitle>
              <CardDescription>Admins vs students</CardDescription>
            </CardHeader>
            <CardContent>
              <RoleDistributionChart data={roleDistribution} />
            </CardContent>
          </Card>
        </section>

        <UsersTable users={tableRows} currentUserId={admin.id} />
      </main>
    </div>
  );
}
