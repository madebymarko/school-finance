import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const gradeId = searchParams.get("gradeId") || undefined;

  const overdueInvoices = await prisma.invoice.findMany({
    where: {
      status: { in: ["OVERDUE", "SENT", "PARTIAL"] },
      balance: { gt: 0 },
      dueDate: { lt: new Date() },
      ...(gradeId && { student: { gradeId } }),
    },
    include: {
      student: {
        include: {
          grade: true,
          parents: {
            include: {
              parent: {
                include: { user: { select: { name: true, email: true, phone: true, whatsappPhone: true } } },
              },
            },
          },
        },
      },
      term: true,
      reminders: { orderBy: { sentAt: "desc" }, take: 1 },
    },
    orderBy: { balance: "desc" },
  });

  // Aggregate by grade
  const byGrade: Record<string, { gradeName: string; count: number; totalArrears: number }> = {};
  let totalArrears = 0;

  for (const inv of overdueInvoices) {
    const grade = inv.student.grade;
    if (!byGrade[grade.id]) {
      byGrade[grade.id] = { gradeName: grade.name, count: 0, totalArrears: 0 };
    }
    byGrade[grade.id].count++;
    const bal = parseFloat(inv.balance.toString());
    byGrade[grade.id].totalArrears += bal;
    totalArrears += bal;
  }

  return NextResponse.json({
    invoices: overdueInvoices,
    summary: {
      totalStudents: new Set(overdueInvoices.map((i) => i.studentId)).size,
      totalInvoices: overdueInvoices.length,
      totalArrears,
      byGrade: Object.values(byGrade),
    },
  });
}
