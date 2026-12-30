import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthorizedCron } from "@/lib/access";
import { sendWhatsAppMessage, interpolateTemplate } from "@/lib/whatsapp";
import { daysBetween } from "@/lib/utils";
import type { ReminderLevel } from "@/generated/prisma/client";

// Daily cron: send due reminders based on schedule
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const schedules = await prisma.reminderSchedule.findMany({ where: { isActive: true } });
    const settings = await prisma.schoolSettings.findFirst();
    const results = { sent: 0, failed: 0, skipped: 0 };

    for (const schedule of schedules) {
      const template = await prisma.reminderTemplate.findFirst({
        where: { level: schedule.level, channel: "WHATSAPP", isActive: true },
      });
      if (!template) continue;

      // Find invoices that are overdue by at least this many days
      // and haven't received this level of reminder yet
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - schedule.daysAfterDue);

      const invoices = await prisma.invoice.findMany({
        where: {
          status: { in: ["OVERDUE", "SENT", "PARTIAL"] },
          balance: { gt: 0 },
          dueDate: { lte: cutoffDate },
          NOT: {
            reminders: { some: { level: schedule.level as ReminderLevel } },
          },
        },
        include: {
          student: {
            include: {
              grade: true,
              parents: {
                where: { isPrimary: true },
                include: {
                  parent: { include: { user: { select: { whatsappPhone: true, phone: true } } } },
                },
              },
            },
          },
        },
      });

      for (const invoice of invoices) {
        const phone = invoice.student.parents[0]?.parent?.user?.whatsappPhone
          || invoice.student.parents[0]?.parent?.user?.phone;

        if (!phone) { results.skipped++; continue; }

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

        await prisma.reminderLog.create({
          data: {
            invoiceId: invoice.id,
            templateId: template.id,
            channel: "WHATSAPP",
            level: schedule.level,
            recipientPhone: phone,
            messageBody,
            status: result.success ? "sent" : "failed",
            errorMessage: result.error,
          },
        });

        if (result.success) results.sent++;
        else results.failed++;
      }
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Send reminders cron error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
