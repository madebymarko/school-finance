import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { DollarSign, TrendingUp, AlertCircle, Percent } from "lucide-react";

export default function DashboardPage() {
  // Placeholder data — will be connected to real queries later
  const stats = [
    {
      title: "Total Expected",
      value: formatCurrency(250000),
      icon: DollarSign,
      description: "Current term fees",
    },
    {
      title: "Total Collected",
      value: formatCurrency(187500),
      icon: TrendingUp,
      description: "Verified payments",
    },
    {
      title: "Outstanding Balance",
      value: formatCurrency(62500),
      icon: AlertCircle,
      description: "Pending collection",
    },
    {
      title: "Collection Rate",
      value: "75%",
      icon: Percent,
      description: "Of total expected",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Finance Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of school finance and billing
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
        <Card>
          <CardHeader>
            <CardTitle>Recent Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Payment history will be displayed here once data is available.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Arrears Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Arrears breakdown by grade will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
