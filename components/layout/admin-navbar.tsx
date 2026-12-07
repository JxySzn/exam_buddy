"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartLine } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";

type Crumb = {
  label: string;
  href?: string;
};

const routeCrumbs: Record<string, Crumb[]> = {
  "/admin_dashboard": [{ label: "Overview" }],
  "/admin_dashboard/exams": [{ label: "Exams" }],
  "/admin_dashboard/exams/new": [
    { label: "Exams", href: "/admin_dashboard/exams" },
    { label: "New exam" },
  ],
  "/admin_dashboard/users": [{ label: "Users" }],
  "/admin_dashboard/results": [{ label: "Results" }],
  "/admin_dashboard/questions": [{ label: "Questions" }],
  "/users": [{ label: "Users" }],
};

function fallbackCrumbs(pathname: string): Crumb[] {
  return pathname
    .split("/")
    .filter(Boolean)
    .filter((segment) => segment !== "admin_dashboard")
    .map((segment) => ({
      label: segment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase()),
    }));
}

function AdminBreadcrumbs() {
  const pathname = usePathname();
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
  const crumbs = routeCrumbs[normalized] ?? fallbackCrumbs(normalized);

  return (
    <>
      {crumbs.map((crumb, index) => (
        <span key={`${crumb.label}-${index}`} className="flex items-center gap-2">
          <span aria-hidden="true" className="hidden sm:inline">
            /
          </span>
          {crumb.href ? (
            <Link href={crumb.href} className="hover:text-foreground">
              {crumb.label}
            </Link>
          ) : (
            <span className="text-foreground truncate font-medium">
              {crumb.label}
            </span>
          )}
        </span>
      ))}
    </>
  );
}

export function AdminNavbar() {
  return (
    <header className="border-border bg-background/80 sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-md">
      <SidebarTrigger className="-ml-1" />
      <span className="bg-border h-4 w-px" />
      <nav
        aria-label="Breadcrumb"
        className="text-muted-foreground flex min-w-0 items-center gap-2 text-sm"
      >
        <span className="hidden sm:inline">Dashboard</span>
        <Suspense fallback={null}>
          <AdminBreadcrumbs />
        </Suspense>
      </nav>
      <div className="ml-auto hidden items-center gap-2 sm:flex">
        <ChartLine className="text-muted-foreground size-4" />
        <span className="text-muted-foreground text-sm">Exam Buddy admin</span>
      </div>
    </header>
  );
}
