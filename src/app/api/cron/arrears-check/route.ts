import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthorizedCron } from "@/lib/access";

// Daily cron: mark overdue invoices
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await prisma.invoice.updateMany({
      where: {
        status: { in: ["SENT", "PARTIAL"] },
        balance: { gt: 0 },
        dueDate: { lt: new Date() },
      },
      data: { status: "OVERDUE" },
    });

    return NextResponse.json({ updated: result.count, message: `Marked ${result.count} invoices as overdue` });
  } catch (error) {
    console.error("Arrears check error:", error);
    return NextResponse.json({ error: "Failed to check arrears" }, { status: 500 });
  }
}
