import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"].includes(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "invoices";

  let data: Record<string, unknown>[] = [];

  if (type === "invoices") {
    const invoices = await prisma.invoice.findMany({
      include: { student: { include: { grade: true } }, term: true, academicYear: true },
      orderBy: { createdAt: "desc" },
    });
    data = invoices.map((i) => ({
      "Invoice #": i.invoiceNumber,
      Student: `${i.student.firstName} ${i.student.lastName}`,
      "Admission No": i.student.admissionNo,
      Grade: i.student.grade.name,
      Term: i.term.name,
      Year: i.academicYear.name,
      "Total Amount": parseFloat(i.totalAmount.toString()),
      "Paid Amount": parseFloat(i.paidAmount.toString()),
      Balance: parseFloat(i.balance.toString()),
      Status: i.status,
      "Due Date": i.dueDate.toISOString().split("T")[0],
    }));
  } else if (type === "payments") {
    const payments = await prisma.payment.findMany({
      include: { student: true, invoice: true },
      orderBy: { createdAt: "desc" },
    });
    data = payments.map((p) => ({
      "Reference": p.referenceNumber,
      Student: `${p.student.firstName} ${p.student.lastName}`,
      "Invoice #": p.invoice.invoiceNumber,
      Amount: parseFloat(p.amount.toString()),
      Method: p.paymentMethod,
      Status: p.status,
      Date: p.paymentDate.toISOString().split("T")[0],
    }));
  } else if (type === "arrears") {
    const invoices = await prisma.invoice.findMany({
      where: { balance: { gt: 0 }, dueDate: { lt: new Date() } },
      include: { student: { include: { grade: true } }, term: true },
      orderBy: { balance: "desc" },
    });
    data = invoices.map((i) => ({
      Student: `${i.student.firstName} ${i.student.lastName}`,
      "Admission No": i.student.admissionNo,
      Grade: i.student.grade.name,
      Term: i.term.name,
      "Invoice #": i.invoiceNumber,
      "Total Due": parseFloat(i.totalAmount.toString()),
      Paid: parseFloat(i.paidAmount.toString()),
      "Outstanding": parseFloat(i.balance.toString()),
      "Due Date": i.dueDate.toISOString().split("T")[0],
    }));
  }

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, type);
  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${type}-report.xlsx"`,
    },
  });
}
