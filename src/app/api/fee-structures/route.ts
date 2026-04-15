import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { feeStructureSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const gradeId = searchParams.get("gradeId") || undefined;
  const termId = searchParams.get("termId") || undefined;
  const academicYearId = searchParams.get("academicYearId") || undefined;

  const structures = await prisma.feeStructure.findMany({
    where: { ...(gradeId && { gradeId }), ...(termId && { termId }), ...(academicYearId && { academicYearId }) },
    include: {
      grade: true,
      term: true,
      academicYear: true,
      feeItems: { include: { feeCategory: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(structures);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = feeStructureSchema.parse(body);

    const totalAmount = data.feeItems.reduce((sum, item) => sum + item.amount, 0);

    const structure = await prisma.$transaction(async (tx) => {
      return tx.feeStructure.create({
        data: {
          name: data.name,
          gradeId: data.gradeId,
          academicYearId: data.academicYearId,
          termId: data.termId,
          totalAmount,
          feeItems: {
            create: data.feeItems.map((item) => ({
              feeCategoryId: item.feeCategoryId,
              amount: item.amount,
              isOptional: item.isOptional ?? false,
            })),
          },
        },
        include: {
          grade: true,
          term: true,
          academicYear: true,
          feeItems: { include: { feeCategory: true } },
        },
      });
    });

    return NextResponse.json(structure, { status: 201 });
  } catch (error) {
    console.error("Create fee structure error:", error);
    return NextResponse.json({ error: "Failed to create fee structure" }, { status: 500 });
  }
}
