import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canSeeStudent } from "@/lib/student-scope";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      student: { include: { grade: true } },
      invoice: { include: { items: true } },
      receipt: true,
    },
  });

  // 404, not 403, so a parent cannot probe for other families' records.
  if (!payment || !(await canSeeStudent(session.user, payment.studentId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(payment);
}
