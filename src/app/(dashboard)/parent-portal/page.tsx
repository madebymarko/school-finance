"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { FileText, CreditCard, Upload } from "lucide-react";

export default function ParentPortalPage() {
  const [invoices, setInvoices] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/invoices").then((r) => r.json()).then((data) => {
      setInvoices(data.invoices || []);
      setLoading(false);
    });
  }, []);

  const totalBalance = invoices.reduce((s, i) => s + parseFloat((i.balance as string) || "0"), 0);
  const totalPaid = invoices.reduce((s, i) => s + parseFloat((i.paidAmount as string) || "0"), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Parent Portal</h1>
        <p className="text-muted-foreground">View your children&apos;s fee status</p>
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-8">Loading...</p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Total Balance Due</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-destructive">{formatCurrency(totalBalance)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Total Paid</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Invoices</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold">{invoices.length}</div></CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/parent-portal/invoices">
              <Card className="cursor-pointer hover:border-primary transition-colors">
                <CardContent className="flex items-center gap-4 pt-6">
                  <FileText className="h-10 w-10 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">View Invoices</p>
                    <p className="text-sm text-muted-foreground">See all fee invoices</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/parent-portal/payments">
              <Card className="cursor-pointer hover:border-primary transition-colors">
                <CardContent className="flex items-center gap-4 pt-6">
                  <CreditCard className="h-10 w-10 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">Payment History</p>
                    <p className="text-sm text-muted-foreground">View all payments</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/parent-portal/upload">
              <Card className="cursor-pointer hover:border-primary transition-colors">
                <CardContent className="flex items-center gap-4 pt-6">
                  <Upload className="h-10 w-10 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">Upload Payment</p>
                    <p className="text-sm text-muted-foreground">Submit bank slip</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
