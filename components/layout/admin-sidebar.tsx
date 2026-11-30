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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
        href: "/dashboard",
        icon: ChartLine,
        iconClassName: "text-brand",
      },
      {
        title: "Exams",
        href: "/dashboard/exams",
        icon: FileQuestion,
        iconClassName: "text-info",
      },
      {
        title: "Results",
        href: "/dashboard/results",
        icon: TrendingUp,
        iconClassName: "text-success",
      },
      {
        title: "Questions",
        href: "/dashboard/questions",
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
        href: "/dashboard/students",
        icon: Users,
        iconClassName: "text-brand",
      },
      {
        title: "Classes",
        href: "/dashboard/classes",
        icon: School,
        iconClassName: "text-info",
      },
      {
        title: "Subjects",
        href: "/dashboard/subjects",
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
        href: "/dashboard/sessions",
        icon: ListTodo,
        iconClassName: "text-success",
      },
      {
        title: "Submissions",
        href: "/dashboard/submissions",
        icon: StickyNote,
        iconClassName: "text-info",
      },
      {
        title: "Automations",
        icon: Workflow,
        iconClassName: "text-warning",
        children: [
          { title: "Rules", href: "/dashboard/automations/rules" },
          { title: "Templates", href: "/dashboard/automations/templates" },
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
        iconClassName: "text-muted-foreground",
        children: [
          { title: "Students", href: "/dashboard/students" },
          { title: "Exams", href: "/dashboard/exams" },
        ],
      },
      {
        title: "Cards",
        icon: Kanban,
        iconClassName: "text-muted-foreground",
        children: [
          { title: "Students", href: "/dashboard/students" },
          { title: "Exams", href: "/dashboard/exams" },
        ],
      },
      {
        title: "Grid",
        icon: LayoutGrid,
        iconClassName: "text-muted-foreground",
        children: [{ title: "Subjects", href: "/dashboard/subjects" }],
      },
      {
        title: "Calendar",
        icon: CalendarDays,
        iconClassName: "text-muted-foreground",
        children: [
          { title: "Schedule", href: "/dashboard/calendar/schedule" },
          { title: "Deadlines", href: "/dashboard/calendar/deadlines" },
        ],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        title: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
        iconClassName: "text-muted-foreground",
      },
      {
        title: "Auth",
        icon: LogIn,
        iconClassName: "text-muted-foreground",
        children: [
          { title: "Sign in", href: "/" },
          { title: "Sign up", href: "/signup" },
        ],
      },
      {
        title: "Help center",
        href: "https://ui.shadcn.com",
        icon: LayoutPanelTop,
        iconClassName: "text-muted-foreground",
        external: true,
      },
    ],
  },
];

function isActivePath(pathname: string, href?: string) {
  if (!href) return false;
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AdminSidebarHeader() {
  return (
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" asChild className="rounded-[6px]">
            <Link href="/dashboard">
              <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md">
                <GraduationCap className="size-4" />
              </span>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold">
                  Exam Buddy
                </span>
                <span className="text-muted-foreground truncate text-xs">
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
          <SidebarMenuButton size="lg" asChild className="rounded-[6px]">
            <Link href="/dashboard/settings">
              <Avatar size="sm" className="size-8">
                <AvatarFallback className="bg-muted text-foreground text-xs font-medium">
                  AM
                </AvatarFallback>
              </Avatar>
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-medium">Alex Morgan</span>
                <span className="text-muted-foreground truncate text-xs">
                  Administrator
                </span>
              </span>
              <ChevronsUpDown className="ml-auto size-4 opacity-70" />
            </Link>
          </SidebarMenuButton>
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
                className="rounded-[6px] text-muted-foreground"
              >
                <Link href="/dashboard">
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-sm text-[9px] font-semibold uppercase",
                      favorite.toneClassName
                    )}
                  >
                    {favorite.letter}
                  </span>
                  <span>{favorite.title}</span>
                  <span className="text-muted-foreground ml-auto text-xs">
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
                        className="rounded-[6px] text-muted-foreground"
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
                    !active && "text-muted-foreground"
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
    <Sidebar collapsible="icon">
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
