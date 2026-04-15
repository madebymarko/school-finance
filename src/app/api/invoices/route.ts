import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || undefined;
  const gradeId = searchParams.get("gradeId") || undefined;
  const studentId = searchParams.get("studentId") || undefined;
  const termId = searchParams.get("termId") || undefined;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  // Parents can only see their children's invoices
  let parentStudentIds: string[] | undefined;
  if (session.user.role === "PARENT") {
    const parent = await prisma.parent.findUnique({
      where: { userId: session.user.id },
      include: { students: { select: { studentId: true } } },
    });
    parentStudentIds = parent?.students.map((s) => s.studentId) ?? [];
  }

  const where = {
    ...(status && { status: status as never }),
    ...(termId && { termId }),
    ...(studentId && { studentId }),
    ...(gradeId && { student: { gradeId } }),
    ...(parentStudentIds && { studentId: { in: parentStudentIds } }),
  };

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: {
        student: { include: { grade: true } },
        term: true,
        academicYear: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.invoice.count({ where }),
  ]);

  return NextResponse.json({
    invoices,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}
