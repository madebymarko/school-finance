import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/types";
import { isStaff } from "@/lib/access";

/**
 * Student ids this user may see, or null for "all" (staff).
 * Anyone else gets only the children linked to their parent profile.
 */
export async function visibleStudentIds(user: SessionUser): Promise<string[] | null> {
  if (isStaff(user.role)) return null;
  const parent = await prisma.parent.findUnique({
    where: { userId: user.id },
    include: { students: { select: { studentId: true } } },
  });
  return parent?.students.map((s) => s.studentId) ?? [];
}

export async function canSeeStudent(user: SessionUser, studentId: string): Promise<boolean> {
  const ids = await visibleStudentIds(user);
  return ids === null || ids.includes(studentId);
}
