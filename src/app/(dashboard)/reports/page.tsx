"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { Download, DollarSign, TrendingUp, AlertCircle, Percent } from "lucide-react";

export default function ReportsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch("/api/reports/collections").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <p className="text-center py-8">Loading...</p>;

  const stats = [
    { title: "Total Expected", value: formatCurrency(data.totalExpected as number), icon: DollarSign },
    { title: "Total Collected", value: formatCurrency(data.totalCollected as number), icon: TrendingUp },
    { title: "Outstanding", value: formatCurrency(data.totalOutstanding as number), icon: AlertCircle },
    { title: "Collection Rate", value: `${data.collectionRate}%`, icon: Percent },
  ];

  const statusCounts = (data.statusCounts || {}) as Record<string, number>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
          <p className="text-muted-foreground">Financial reports and analytics</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.open("/api/reports/export?type=invoices", "_blank")}>
            <Download className="mr-2 h-4 w-4" /> Invoices
          </Button>
          <Button variant="outline" onClick={() => window.open("/api/reports/export?type=payments", "_blank")}>
            <Download className="mr-2 h-4 w-4" /> Payments
          </Button>
          <Button variant="outline" onClick={() => window.open("/api/reports/export?type=arrears", "_blank")}>
            <Download className="mr-2 h-4 w-4" /> Arrears
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Invoice Status Breakdown</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between rounded-md border p-3">
                <span className="text-sm font-medium">{status}</span>
                <span className="text-lg font-bold">{count}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Total invoices: {data.totalInvoices as number}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
