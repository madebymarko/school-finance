import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { termSchema } from "@/lib/validators";

const ADMIN_ROLES = ["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"] as const;

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const academicYearId = searchParams.get("academicYearId");

    const terms = await prisma.term.findMany({
      where: academicYearId ? { academicYearId } : undefined,
      include: { academicYear: true },
      orderBy: { startDate: "asc" },
    });

    return NextResponse.json(terms);
  } catch (error) {
    console.error("Failed to fetch terms:", error);
    return NextResponse.json(
      { error: "Failed to fetch terms" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!ADMIN_ROLES.includes(session.user.role as (typeof ADMIN_ROLES)[number])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
          where: { isCurrent: true },
          data: { isCurrent: false },
        });
      }

      return tx.term.create({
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

    return NextResponse.json(term, { status: 201 });
  } catch (error) {
    console.error("Failed to create term:", error);
    return NextResponse.json(
      { error: "Failed to create term" },
      { status: 500 }
    );
  }
}
