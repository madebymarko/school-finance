import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_SLIP_BYTES, slipExtension } from "@/lib/access";
import { canSeeStudent } from "@/lib/student-scope";
import { processSlipOCR } from "@/lib/ocr";
import { generateReference } from "@/lib/utils";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const invoiceId = formData.get("invoiceId") as string | null;
    const studentId = formData.get("studentId") as string | null;

    if (!file || !invoiceId || !studentId) {
      return NextResponse.json({ error: "Missing file, invoiceId, or studentId" }, { status: 400 });
    }

    const extension = slipExtension(file.type);
    if (!extension) {
      return NextResponse.json({ error: "Upload a JPG, PNG or WebP image" }, { status: 415 });
    }
    if (file.size > MAX_SLIP_BYTES) {
      return NextResponse.json({ error: "Image is larger than 8 MB" }, { status: 413 });
    }

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, select: { studentId: true } });
    if (!invoice || invoice.studentId !== studentId || !(await canSeeStudent(session.user, studentId))) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Save file
    const uploadDir = join(process.cwd(), "uploads", "payment-slips");
    await mkdir(uploadDir, { recursive: true });

    const filename = `${randomUUID()}.${extension}`;
    const filepath = join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filepath, buffer);

    const bankSlipUrl = `/uploads/payment-slips/${filename}`;

    // Run OCR
    let ocrResult;
    try {
      ocrResult = await processSlipOCR(filepath);
    } catch (ocrError) {
      console.error("OCR processing error:", ocrError);
      ocrResult = null;
    }

    // Get payment reference number
    const settings = await prisma.schoolSettings.findFirst();
    const nextNo = settings?.nextPaymentNo ?? 1;
    const referenceNumber = generateReference(settings?.paymentPrefix ?? "PAY", nextNo);

    // Create payment record
    const payment = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          referenceNumber,
          invoiceId,
          studentId,
          amount: ocrResult?.extractedAmount ?? 0,
          paymentMethod: "BANK_TRANSFER",
          paymentDate: ocrResult?.extractedDate ?? new Date(),
          status: "PENDING",
          bankSlipUrl,
          bankSlipOcrText: ocrResult?.rawText ?? null,
          ocrExtractedAmount: ocrResult?.extractedAmount ?? null,
          ocrExtractedDate: ocrResult?.extractedDate ?? null,
          ocrExtractedRef: ocrResult?.extractedRef ?? null,
          ocrConfidence: ocrResult?.confidence ?? null,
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

    return NextResponse.json({
      payment,
      ocrResult: ocrResult ?? null,
    }, { status: 201 });
  } catch (error) {
    console.error("Payment upload error:", error);
    return NextResponse.json({ error: "Failed to process payment upload" }, { status: 500 });
  }
}
