import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DollarSign, TrendingUp, AlertCircle, Percent, Users, GraduationCap } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  // Real aggregated data from database
  const [invoiceAgg, verifiedPayments, recentPayments, overdueByGrade, studentCount, pendingPayments] =
    await Promise.all([
      // Total expected from all SENT/PARTIAL/OVERDUE/PAID invoices
      prisma.invoice.aggregate({
        where: { status: { in: ["SENT", "PARTIAL", "OVERDUE", "PAID"] } },
        _sum: { totalAmount: true, paidAmount: true, balance: true },
      }),
      // Total verified payments
      prisma.payment.aggregate({
        where: { status: "VERIFIED" },
        _sum: { amount: true },
        _count: true,
      }),
      // Recent payments (last 10)
      prisma.payment.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          student: true,
          invoice: true,
        },
      }),
      // Arrears by grade
      prisma.invoice.findMany({
        where: { status: { in: ["OVERDUE", "PARTIAL"] } },
        include: { student: { include: { grade: true } } },
      }),
      // Student count
      prisma.student.count({ where: { isActive: true } }),
      // Pending payment count
      prisma.payment.count({ where: { status: "PENDING" } }),
    ]);

  const totalExpected = Number(invoiceAgg._sum.totalAmount || 0);
  const totalCollected = Number(verifiedPayments._sum.amount || 0);
  const totalOutstanding = Number(invoiceAgg._sum.balance || 0);
  const collectionRate = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

  // Group arrears by grade
  const arrearsByGrade: Record<string, { count: number; amount: number }> = {};
  for (const inv of overdueByGrade) {
    const gradeName = inv.student.grade.name;
    if (!arrearsByGrade[gradeName]) {
      arrearsByGrade[gradeName] = { count: 0, amount: 0 };
    }
    arrearsByGrade[gradeName].count++;
    arrearsByGrade[gradeName].amount += Number(inv.balance);
  }

  const stats = [
    {
      title: "Total Expected",
      value: formatCurrency(totalExpected),
      icon: DollarSign,
      description: "Current term fees",
    },
    {
      title: "Total Collected",
      value: formatCurrency(totalCollected),
      icon: TrendingUp,
      description: `${verifiedPayments._count} verified payments`,
    },
    {
      title: "Outstanding",
      value: formatCurrency(totalOutstanding),
      icon: AlertCircle,
      description: `${pendingPayments} pending verification`,
    },
    {
      title: "Collection Rate",
      value: `${collectionRate}%`,
      icon: Percent,
      description: `${studentCount} students enrolled`,
    },
  ];

  const statusColors: Record<string, string> = {
    VERIFIED: "bg-green-100 text-green-800",
    PENDING: "bg-yellow-100 text-yellow-800",
    REJECTED: "bg-red-100 text-red-800",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Finance Dashboard</h1>
        <p className="text-muted-foreground">
          Lyton Primary School — Term 1, 2026
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Recent Payments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Recent Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentPayments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              <div className="space-y-3">
                {recentPayments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between border-b pb-2 last:border-0"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">
                        {payment.student.firstName} {payment.student.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {payment.referenceNumber} · {formatDate(payment.paymentDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={statusColors[payment.status] || ""}
                      >
                        {payment.status}
                      </Badge>
                      <span className="text-sm font-semibold">
                        {formatCurrency(Number(payment.amount))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Arrears by Grade */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Arrears by Grade
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(arrearsByGrade).length === 0 ? (
              <p className="text-sm text-muted-foreground">No outstanding arrears.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(arrearsByGrade)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([grade, data]) => (
                    <div
                      key={grade}
                      className="flex items-center justify-between border-b pb-2 last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{grade}</p>
                          <p className="text-xs text-muted-foreground">
                            {data.count} student{data.count > 1 ? "s" : ""}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-red-600">
                        {formatCurrency(data.amount)}
                      </span>
                    </div>
                  ))}
                <div className="mt-2 flex items-center justify-between pt-2 border-t">
                  <p className="text-sm font-bold">Total Arrears</p>
                  <p className="text-sm font-bold text-red-600">
                    {formatCurrency(
                      Object.values(arrearsByGrade).reduce((sum, d) => sum + d.amount, 0)
                    )}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
