import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateInvoicesSchema } from "@/lib/validators";
import { generateReference } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = generateInvoicesSchema.parse(body);

    // Find fee structure
    const feeStructure = await prisma.feeStructure.findUnique({
      where: {
        gradeId_academicYearId_termId: {
          gradeId: data.gradeId,
          academicYearId: data.academicYearId,
          termId: data.termId,
        },
      },
      include: { feeItems: { include: { feeCategory: true } } },
    });

    if (!feeStructure) {
      return NextResponse.json({ error: "No fee structure found for this grade/year/term" }, { status: 404 });
    }

    // Find all active students in the grade
    const students = await prisma.student.findMany({
      where: { gradeId: data.gradeId, isActive: true },
    });

    if (students.length === 0) {
      return NextResponse.json({ error: "No active students in this grade" }, { status: 404 });
    }

    // Check for existing invoices to avoid duplicates
    const existingInvoices = await prisma.invoice.findMany({
      where: {
        feeStructureId: feeStructure.id,
        studentId: { in: students.map((s) => s.id) },
      },
      select: { studentId: true },
    });

    const existingStudentIds = new Set(existingInvoices.map((i) => i.studentId));
    const newStudents = students.filter((s) => !existingStudentIds.has(s.id));

    if (newStudents.length === 0) {
      return NextResponse.json({ error: "Invoices already exist for all students" }, { status: 409 });
    }

    // Generate invoices in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const settings = await tx.schoolSettings.findFirst();
      let nextNo = settings?.nextInvoiceNo ?? 1;

      const invoices = [];
      for (const student of newStudents) {
        const invoiceNumber = generateReference(settings?.invoicePrefix ?? "INV", nextNo);
        nextNo++;

        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber,
            studentId: student.id,
            feeStructureId: feeStructure.id,
            academicYearId: data.academicYearId,
            termId: data.termId,
            subtotal: feeStructure.totalAmount,
            totalAmount: feeStructure.totalAmount,
            balance: feeStructure.totalAmount,
            dueDate: new Date(data.dueDate),
            status: "SENT",
            sentAt: new Date(),
            items: {
              create: feeStructure.feeItems.map((item) => ({
                feeItemId: item.id,
                description: item.feeCategory.name,
                amount: item.amount,
              })),
            },
          },
        });

        invoices.push(invoice);
      }

      // Update the counter
      if (settings) {
        await tx.schoolSettings.update({
          where: { id: settings.id },
          data: { nextInvoiceNo: nextNo },
        });
      }

      return invoices;
    });

    return NextResponse.json({
      success: true,
      count: result.length,
      message: `Generated ${result.length} invoices`,
    }, { status: 201 });
  } catch (error) {
    console.error("Generate invoices error:", error);
    return NextResponse.json({ error: "Failed to generate invoices" }, { status: 500 });
  }
}
