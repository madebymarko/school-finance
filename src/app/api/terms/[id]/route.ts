import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { termSchema } from "@/lib/validators";

const ADMIN_ROLES = ["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"] as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const term = await prisma.term.findUnique({
      where: { id },
      include: { academicYear: true },
    });

    if (!term) {
      return NextResponse.json({ error: "Term not found" }, { status: 404 });
    }

    return NextResponse.json(term);
  } catch (error) {
    console.error("Failed to fetch term:", error);
    return NextResponse.json(
      { error: "Failed to fetch term" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!ADMIN_ROLES.includes(session.user.role as (typeof ADMIN_ROLES)[number])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = termSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, startDate, endDate, academicYearId, isCurrent } = parsed.data;

    const term = await prisma.$transaction(async (tx) => {
      if (isCurrent) {
        await tx.term.updateMany({
          where: { isCurrent: true, id: { not: id } },
          data: { isCurrent: false },
        });
      }

      return tx.term.update({
        where: { id },
        data: {
          name,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          academicYearId,
          isCurrent: isCurrent ?? false,
        },
        include: { academicYear: true },
      });
    });

    return NextResponse.json(term);
  } catch (error) {
    console.error("Failed to update term:", error);
    return NextResponse.json(
      { error: "Failed to update term" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!ADMIN_ROLES.includes(session.user.role as (typeof ADMIN_ROLES)[number])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    const invoiceCount = await prisma.invoice.count({
      where: { termId: id },
    });

    if (invoiceCount > 0) {
      return NextResponse.json(
        { error: "Cannot delete term with existing invoices" },
        { status: 409 }
      );
    }

    await prisma.term.delete({ where: { id } });

    return NextResponse.json({ message: "Term deleted" });
  } catch (error) {
    console.error("Failed to delete term:", error);
    return NextResponse.json(
      { error: "Failed to delete term" },
      { status: 500 }
    );
  }
}
