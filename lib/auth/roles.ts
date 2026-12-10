export type AppRole = "admin" | "student";

const roleAreas: Record<AppRole, string[]> = {
  admin: ["/admin_dashboard", "/users"],
  // Students have no dashboard area: they only enter exams via /exam/[id]
  // links. An empty area keeps isPathAllowedForRole from treating any
  // admin path as allowed for them.
  student: [],
};

const roleHomePaths: Record<AppRole, string> = {
  admin: "/admin_dashboard",
  // No student dashboard exists. Students land on the sign-in page; the
  // proxy special-cases them so this does not redirect-loop (proxy.ts).
  student: "/signin",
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
