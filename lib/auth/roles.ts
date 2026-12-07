export type AppRole = "admin" | "student";

const roleAreas: Record<AppRole, string[]> = {
  admin: ["/admin_dashboard", "/users"],
  student: ["/student_dashboard", "/exam"],
};

const roleHomePaths: Record<AppRole, string> = {
  admin: "/admin_dashboard",
  student: "/student_dashboard",
};

export const protectedPaths = Object.values(roleAreas).flat();

export function getHomePath(role: AppRole) {
  return roleHomePaths[role];
}

export function isPathInArea(pathname: string, prefixes: string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isPathAllowedForRole(pathname: string, role: AppRole) {
  return !(Object.keys(roleAreas) as AppRole[]).some(
    (otherRole) =>
      otherRole !== role && isPathInArea(pathname, roleAreas[otherRole]),
  );
}
