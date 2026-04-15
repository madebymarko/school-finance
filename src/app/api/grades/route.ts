import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gradeSchema } from "@/lib/validators";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const grades = await prisma.grade.findMany({
    orderBy: { level: "asc" },
    include: { _count: { select: { students: true } } },
  });

  return NextResponse.json(grades);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = gradeSchema.parse(body);
    const grade = await prisma.grade.create({ data });
    return NextResponse.json(grade, { status: 201 });
  } catch (error) {
    console.error("Create grade error:", error);
    return NextResponse.json({ error: "Failed to create grade" }, { status: 500 });
  }
}
