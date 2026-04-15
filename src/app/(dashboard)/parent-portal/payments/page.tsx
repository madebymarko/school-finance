"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ParentPaymentsPage() {
  const [payments, setPayments] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/payments").then((r) => r.json()).then((data) => {
      setPayments(data.payments || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">My Payments</h1>
      <Card>
        <CardHeader><CardTitle>Payment History</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => {
                  const receipt = p.receipt as Record<string, unknown> | null;
                  return (
                    <TableRow key={p.id as string}>
                      <TableCell className="font-mono">{p.referenceNumber as string}</TableCell>
                      <TableCell>{formatCurrency(p.amount as number)}</TableCell>
                      <TableCell>{(p.paymentMethod as string).replace("_", " ")}</TableCell>
                      <TableCell>
                        <Badge variant={p.status === "VERIFIED" ? "default" : p.status === "REJECTED" ? "destructive" : "secondary"}>
                          {p.status as string}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(p.paymentDate as string)}</TableCell>
                      <TableCell>{receipt ? <Badge variant="outline">{receipt.receiptNumber as string}</Badge> : "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
