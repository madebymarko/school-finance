import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const termId = searchParams.get("termId") || undefined;

  const invoices = await prisma.invoice.findMany({
    where: { ...(termId && { termId }) },
    select: { totalAmount: true, paidAmount: true, balance: true, status: true },
  });

  const totalExpected = invoices.reduce((s, i) => s + parseFloat(i.totalAmount.toString()), 0);
  const totalCollected = invoices.reduce((s, i) => s + parseFloat(i.paidAmount.toString()), 0);
  const totalOutstanding = invoices.reduce((s, i) => s + parseFloat(i.balance.toString()), 0);
  const collectionRate = totalExpected > 0 ? (totalCollected / totalExpected) * 100 : 0;

  const statusCounts = invoices.reduce((acc, i) => {
    acc[i.status] = (acc[i.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return NextResponse.json({
    totalExpected,
    totalCollected,
    totalOutstanding,
    collectionRate: Math.round(collectionRate * 100) / 100,
    totalInvoices: invoices.length,
    statusCounts,
  });
}
