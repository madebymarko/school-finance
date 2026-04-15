import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyPaymentSchema } from "@/lib/validators";
import { generateReference } from "@/lib/utils";
import { Decimal } from "@/generated/prisma/runtime/library";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const data = verifyPaymentSchema.parse(body);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { invoice: true },
    });

    if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    if (payment.status !== "PENDING") {
      return NextResponse.json({ error: "Payment already processed" }, { status: 409 });
    }

    if (data.action === "REJECT") {
      const rejected = await prisma.payment.update({
        where: { id },
        data: {
          status: "REJECTED",
          verifiedById: session.user.id,
          verifiedAt: new Date(),
          rejectionReason: data.rejectionReason,
        },
      });
      return NextResponse.json(rejected);
    }

    // VERIFY: update payment, invoice, and create receipt in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update payment status
      const verifiedPayment = await tx.payment.update({
        where: { id },
        data: {
          status: "VERIFIED",
          verifiedById: session.user.id,
          verifiedAt: new Date(),
        },
      });

      // Update invoice paid amount and balance
      const newPaidAmount = new Decimal(payment.invoice.paidAmount.toString())
        .plus(payment.amount.toString());
      const newBalance = new Decimal(payment.invoice.totalAmount.toString())
        .minus(newPaidAmount.toString());

      let invoiceStatus = payment.invoice.status;
      if (newBalance.lessThanOrEqualTo(0)) {
        invoiceStatus = "PAID";
      } else if (newPaidAmount.greaterThan(0)) {
        invoiceStatus = "PARTIAL";
      }

      await tx.invoice.update({
        where: { id: payment.invoiceId },
        data: {
          paidAmount: newPaidAmount,
          balance: newBalance.lessThan(0) ? 0 : newBalance,
          status: invoiceStatus,
        },
      });

      // Create receipt
      const settings = await tx.schoolSettings.findFirst();
      let nextReceiptNo = settings?.nextReceiptNo ?? 1;
      const receiptNumber = generateReference(settings?.receiptPrefix ?? "RCT", nextReceiptNo);

      const receipt = await tx.receipt.create({
        data: {
          receiptNumber,
          paymentId: id,
          amount: payment.amount,
        },
      });

      if (settings) {
        await tx.schoolSettings.update({
          where: { id: settings.id },
          data: { nextReceiptNo: nextReceiptNo + 1 },
        });
      }

      return { payment: verifiedPayment, receipt };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json({ error: "Failed to verify payment" }, { status: 500 });
  }
}
