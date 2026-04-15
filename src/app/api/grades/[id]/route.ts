import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const grade = await prisma.grade.findUnique({
    where: { id },
    include: { students: { where: { isActive: true } }, _count: { select: { students: true } } },
  });

  if (!grade) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(grade);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const grade = await prisma.grade.update({ where: { id }, data: body });
  return NextResponse.json(grade);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const studentCount = await prisma.student.count({ where: { gradeId: id } });
  if (studentCount > 0) {
    return NextResponse.json({ error: "Cannot delete grade with students" }, { status: 409 });
  }

  await prisma.grade.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
