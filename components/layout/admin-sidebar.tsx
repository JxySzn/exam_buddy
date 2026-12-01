"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ChartLine,
  ChevronRight,
  ChevronsUpDown,
  ExternalLink,
  FileQuestion,
  GraduationCap,
  Kanban,
  LayoutGrid,
  LayoutPanelTop,
  ListFilter,
  ListTodo,
  LogIn,
  LogOut,
  School,
  Settings,
  StickyNote,
  Table2,
  TrendingUp,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

import { cn } from "cn";
import { signout } from "@/app/(auth)/actions";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";

type NavChild = {
  title: string;
  href: string;
};

type NavItem = {
  title: string;
  href?: string;
  icon: LucideIcon;
  iconClassName?: string;
  external?: boolean;
  children?: NavChild[];
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

type Favorite = {
  title: string;
  type: string;
  letter: string;
  toneClassName: string;
};

/**
 * Placeholder pinned items. Kept as data so real favorites can be swapped in
 * without touching the layout, mirroring the reference sidebar.
 */
const favorites: Favorite[] = [
  {
    title: "Biology 101",
    type: "Exam",
    letter: "B",
    toneClassName: "bg-brand/10 text-brand",
  },
  {
    title: "Aisha Rahman",
    type: "Student",
    letter: "A",
    toneClassName: "bg-info/10 text-info",
  },
  {
    title: "Midterm results",
    type: "Result",
    letter: "M",
    toneClassName: "bg-success/10 text-success",
  },
];

const navGroups: NavGroup[] = [
  {
    label: "Dashboard",
    items: [
      {
        title: "Overview",
        href: "/admin_dashboard",
        icon: ChartLine,
        iconClassName: "text-brand",
      },
      {
        title: "Exams",
        href: "/admin_dashboard/exams",
        icon: FileQuestion,
        iconClassName: "text-info",
      },
      {
        title: "Results",
        href: "/admin_dashboard/results",
        icon: TrendingUp,
        iconClassName: "text-success",
      },
      {
        title: "Questions",
        href: "/admin_dashboard/questions",
        icon: ListFilter,
        iconClassName: "text-brand",
      },
    ],
  },
  {
    label: "Exams",
    items: [
      {
        title: "Students",
        href: "/admin_dashboard/students",
        icon: Users,
        iconClassName: "text-brand",
      },
      {
        title: "Classes",
        href: "/admin_dashboard/classes",
        icon: School,
        iconClassName: "text-info",
      },
      {
        title: "Subjects",
        href: "/admin_dashboard/subjects",
        icon: BookOpen,
        iconClassName: "text-danger",
      },
    ],
  },
  {
    label: "Workspace",
    items: [
      {
        title: "Sessions",
        href: "/admin_dashboard/sessions",
        icon: ListTodo,
        iconClassName: "text-success",
      },
      {
        title: "Submissions",
        href: "/admin_dashboard/submissions",
        icon: StickyNote,
        iconClassName: "text-info",
      },
      {
        title: "Automations",
        icon: Workflow,
        iconClassName: "text-warning",
        children: [
          { title: "Rules", href: "/admin_dashboard/automations/rules" },
          { title: "Templates", href: "/admin_dashboard/automations/templates" },
        ],
      },
    ],
  },
  {
    label: "Views",
    items: [
      {
        title: "Table",
        icon: Table2,
        iconClassName: "text-sidebar-foreground/70",
        children: [
          { title: "Students", href: "/admin_dashboard/students" },
          { title: "Exams", href: "/admin_dashboard/exams" },
        ],
      },
      {
        title: "Cards",
        icon: Kanban,
        iconClassName: "text-sidebar-foreground/70",
        children: [
          { title: "Students", href: "/admin_dashboard/students" },
          { title: "Exams", href: "/admin_dashboard/exams" },
        ],
      },
      {
        title: "Grid",
        icon: LayoutGrid,
        iconClassName: "text-sidebar-foreground/70",
        children: [{ title: "Subjects", href: "/admin_dashboard/subjects" }],
      },
      {
        title: "Calendar",
        icon: CalendarDays,
        iconClassName: "text-sidebar-foreground/70",
        children: [
          { title: "Schedule", href: "/admin_dashboard/calendar/schedule" },
          { title: "Deadlines", href: "/admin_dashboard/calendar/deadlines" },
        ],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        title: "Settings",
        href: "/admin_dashboard/settings",
        icon: Settings,
        iconClassName: "text-sidebar-foreground/70",
      },
      {
        title: "Auth",
        icon: LogIn,
        iconClassName: "text-sidebar-foreground/70",
        children: [
          { title: "Sign in", href: "/signin" },
          { title: "Sign up", href: "/signup" },
        ],
      },
      {
        title: "Help center",
        href: "https://ui.shadcn.com",
        icon: LayoutPanelTop,
        iconClassName: "text-sidebar-foreground/70",
        external: true,
      },
    ],
  },
];

function isActivePath(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/admin_dashboard") return pathname === "/admin_dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AdminSidebarHeader() {
  return (
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" asChild className="rounded-[6px]">
            <Link href="/admin_dashboard">
              <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-[6px]">
                <GraduationCap className="size-4" />
              </span>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold">
                  Exam Buddy
                </span>
                <span className="text-sidebar-foreground/70 truncate text-xs">
                  Admin workspace
                </span>
              </span>
              <ChevronsUpDown className="ml-auto size-4 opacity-70" />
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  );
}

function AdminSidebarFooter() {
  return (
    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <form action={signout}>
            <SidebarMenuButton
              type="submit"
              size="lg"
              className="rounded-[6px] text-sidebar-foreground/70 w-full"
            >
              <span className="bg-muted text-foreground flex size-8 shrink-0 items-center justify-center rounded-[6px]">
                <LogOut className="size-4" />
              </span>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-medium">Sign out</span>
                <span className="text-sidebar-foreground/70 truncate text-xs">
                  End your session
                </span>
              </span>
            </SidebarMenuButton>
          </form>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}

function FavoritesGroup() {
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="h-7 rounded-[6px] text-[11px]">
        Favorites
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {favorites.map((favorite) => (
            <SidebarMenuItem key={favorite.title}>
              <SidebarMenuButton
                asChild
                className="rounded-[6px] text-sidebar-foreground/70"
              >
                <Link href="/admin_dashboard">
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-sm text-[9px] font-semibold uppercase",
                      favorite.toneClassName
                    )}
                  >
                    {favorite.letter}
                  </span>
                  <span>{favorite.title}</span>
                  <span className="text-sidebar-foreground/70 ml-auto text-xs">
                    {favorite.type}
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function NavGroup({ group, pathname }: { group: NavGroup; pathname: string }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="h-7 rounded-[6px] text-[11px]">
        {group.label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;

            if (item.children?.length) {
              return (
                <Collapsible
                  key={item.title}
                  asChild
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip={item.title}
                        className="rounded-[6px] text-sidebar-foreground/70"
                      >
                        <Icon
                          className={cn("shrink-0", item.iconClassName)}
                        />
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.children.map((child) => (
                          <SidebarMenuSubItem key={child.title}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={pathname === child.href}
                            >
                              <Link href={child.href}>{child.title}</Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            }

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  tooltip={item.title}
                  className={cn(
                    "rounded-[6px]",
                    !active && "text-sidebar-foreground/70"
                  )}
                >
                  <Link
                    href={item.href ?? "#"}
                    {...(item.external
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                  >
                    <Icon className={cn("shrink-0", item.iconClassName)} />
                    <span>{item.title}</span>
                    {item.external ? (
                      <ExternalLink className="ml-auto size-3.5 opacity-60" />
                    ) : null}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" variant="sidebar" className="group-data-[side=left]:border-r-0">
      <AdminSidebarHeader />
      <SidebarContent>
        <FavoritesGroup />
        {navGroups.map((group) => (
          <NavGroup key={group.label} group={group} pathname={pathname} />
        ))}
      </SidebarContent>
      <AdminSidebarFooter />
      <SidebarRail />
    </Sidebar>
  );
}
