import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const structure = await prisma.feeStructure.findUnique({
    where: { id },
    include: {
      grade: true,
      term: true,
      academicYear: true,
      feeItems: { include: { feeCategory: true } },
    },
  });

  if (!structure) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(structure);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const totalAmount = body.feeItems
      ? body.feeItems.reduce((sum: number, item: { amount: number }) => sum + item.amount, 0)
      : undefined;

    const structure = await prisma.$transaction(async (tx) => {
      if (body.feeItems) {
        await tx.feeItem.deleteMany({ where: { feeStructureId: id } });
      }

      return tx.feeStructure.update({
        where: { id },
        data: {
          name: body.name,
          gradeId: body.gradeId,
          academicYearId: body.academicYearId,
          termId: body.termId,
          ...(totalAmount !== undefined && { totalAmount }),
          ...(body.feeItems && {
            feeItems: {
              create: body.feeItems.map((item: { feeCategoryId: string; amount: number; isOptional?: boolean }) => ({
                feeCategoryId: item.feeCategoryId,
                amount: item.amount,
                isOptional: item.isOptional ?? false,
              })),
            },
          }),
        },
        include: {
          grade: true,
          term: true,
          academicYear: true,
          feeItems: { include: { feeCategory: true } },
        },
      });
    });

    return NextResponse.json(structure);
  } catch (error) {
    console.error("Update fee structure error:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const invoiceCount = await prisma.invoice.count({ where: { feeStructureId: id } });
  if (invoiceCount > 0) {
    return NextResponse.json({ error: "Cannot delete: invoices exist" }, { status: 409 });
  }

  await prisma.feeStructure.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
