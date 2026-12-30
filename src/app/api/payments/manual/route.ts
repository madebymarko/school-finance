import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { manualPaymentSchema } from "@/lib/validators";
import { generateReference } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = manualPaymentSchema.parse(body);

    const settings = await prisma.schoolSettings.findFirst();
    const nextNo = settings?.nextPaymentNo ?? 1;
    const referenceNumber = generateReference(settings?.paymentPrefix ?? "PAY", nextNo);

    const payment = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          referenceNumber,
          invoiceId: data.invoiceId,
          studentId: data.studentId,
          amount: data.amount,
          paymentMethod: data.paymentMethod,
          paymentDate: new Date(data.paymentDate),
          status: "PENDING",
          notes: data.notes,
        },
        include: { invoice: true, student: true },
      });

      if (settings) {
        await tx.schoolSettings.update({
          where: { id: settings.id },
          data: { nextPaymentNo: nextNo + 1 },
        });
      }

      return payment;
    });

    return NextResponse.json(payment, { status: 201 });
  } catch (error) {
    console.error("Manual payment error:", error);
    return NextResponse.json({ error: "Failed to create payment" }, { status: 500 });
  }
}
