import type { Document, Prisma } from "@prisma/client";
import type { AuthenticatedUser } from "@/lib/auth";

export function canAccessDocument(
  user: Pick<AuthenticatedUser, "status" | "role" | "departmentId">,
  doc: Pick<Document, "accessLevel" | "departmentId">
): boolean {
  if (user.status !== "ACTIVE") return false;
  if (user.role === "EXEC_ADMIN") return true;
  if (doc.accessLevel === "EXEC_ONLY") return false;
  if (doc.accessLevel === "DEPARTMENT_ONLY") {
    return user.departmentId === doc.departmentId;
  }
  if (doc.accessLevel === "ORG_WIDE") return true;
  return false;
}

export function documentVisibilityWhere(
  user: Pick<AuthenticatedUser, "status" | "role" | "departmentId">
): Prisma.DocumentWhereInput {
  if (user.status !== "ACTIVE") {
    // Impossible condition so no documents are returned
    return { id: "__NONE__" };
  }
  if (user.role === "EXEC_ADMIN") {
    return {};
  }
  return {
    OR: [
      { accessLevel: "ORG_WIDE" },
      {
        AND: [
          { accessLevel: "DEPARTMENT_ONLY" },
          { departmentId: user.departmentId },
        ],
      },
    ],
  };
}

export function canManageDepartment(
  user: Pick<AuthenticatedUser, "status" | "role" | "departmentId">,
  departmentId: string
): boolean {
  if (user.status !== "ACTIVE") return false;
  if (user.role === "EXEC_ADMIN") return true;
  return (
    (user.role === "DEPT_HEAD" || user.role === "OFFICER") &&
    user.departmentId === departmentId
  );
}

export function canOffboardUsers(
  user: Pick<AuthenticatedUser, "status" | "role">
): boolean {
  return user.status === "ACTIVE" && user.role === "EXEC_ADMIN";
}
