import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { visibleStudentIds } from "@/lib/student-scope";
import { studentSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const gradeId = searchParams.get("gradeId") || undefined;
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const visibleIds = await visibleStudentIds(session.user);

  const where = {
    isActive: true,
    ...(visibleIds && { id: { in: visibleIds } }),
    ...(gradeId && { gradeId }),
    ...(search && {
      OR: [
        { firstName: { contains: search, mode: "insensitive" as const } },
        { lastName: { contains: search, mode: "insensitive" as const } },
        { admissionNo: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  };

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      include: {
        grade: true,
        parents: { include: { parent: { include: { user: { select: { name: true, email: true, phone: true } } } } } },
      },
      orderBy: { firstName: "asc" },
      skip,
      take: limit,
    }),
    prisma.student.count({ where }),
  ]);

  return NextResponse.json({
    students,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = studentSchema.parse(body);

    const student = await prisma.student.create({
      data: {
        admissionNo: data.admissionNo,
        firstName: data.firstName,
        lastName: data.lastName,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
        gradeId: data.gradeId,
        ...(data.parentIds?.length && {
          parents: {
            create: data.parentIds.map((parentId, i) => ({
              parentId,
              isPrimary: i === 0,
            })),
          },
        }),
      },
      include: { grade: true, parents: true },
    });

    return NextResponse.json(student, { status: 201 });
  } catch (error) {
    console.error("Create student error:", error);
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 });
  }
}
