import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppMessage, interpolateTemplate } from "@/lib/whatsapp";
import { daysBetween } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { level, invoiceIds } = body;

    // Get the template for this level
    const template = await prisma.reminderTemplate.findFirst({
      where: {
        ...(level && { level }),
        channel: "WHATSAPP",
        isActive: true,
      },
    });

    if (!template) {
      return NextResponse.json({ error: "No active WhatsApp template found" }, { status: 404 });
    }

    // Get overdue invoices
    const where = {
      status: { in: ["OVERDUE", "SENT", "PARTIAL"] as const },
      balance: { gt: 0 },
      dueDate: { lt: new Date() },
      ...(invoiceIds && { id: { in: invoiceIds } }),
    };

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        student: {
          include: {
            grade: true,
            parents: {
              where: { isPrimary: true },
              include: {
                parent: { include: { user: { select: { whatsappPhone: true, phone: true, name: true } } } },
              },
            },
          },
        },
        term: true,
        academicYear: true,
      },
    });

    const settings = await prisma.schoolSettings.findFirst();
    const results = { sent: 0, failed: 0, skipped: 0, errors: [] as string[] };

    for (const invoice of invoices) {
      const primaryParent = invoice.student.parents[0]?.parent;
      const phone = primaryParent?.user?.whatsappPhone || primaryParent?.user?.phone;

      if (!phone) {
        results.skipped++;
        continue;
      }

      const daysOverdue = daysBetween(invoice.dueDate, new Date());
      const messageBody = interpolateTemplate(template.body, {
        studentName: `${invoice.student.firstName} ${invoice.student.lastName}`,
        amount: invoice.balance.toString(),
        currency: settings?.currency ?? "USD",
        dueDate: invoice.dueDate.toLocaleDateString(),
        grade: invoice.student.grade.name,
        daysOverdue,
        schoolName: settings?.schoolName ?? "School",
        invoiceNumber: invoice.invoiceNumber,
      });

      const result = await sendWhatsAppMessage({ to: phone, body: messageBody });

      // Log the reminder
      await prisma.reminderLog.create({
        data: {
          invoiceId: invoice.id,
          templateId: template.id,
          channel: "WHATSAPP",
          level: template.level,
          recipientPhone: phone,
          messageBody,
          status: result.success ? "sent" : "failed",
          errorMessage: result.error,
        },
      });

      if (result.success) {
        results.sent++;
      } else {
        results.failed++;
        results.errors.push(`${invoice.invoiceNumber}: ${result.error}`);
      }
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Send reminders error:", error);
    return NextResponse.json({ error: "Failed to send reminders" }, { status: 500 });
  }
}
