"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ReceiptsPage() {
  const [payments, setPayments] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/payments?status=VERIFIED").then((r) => r.json()).then((data) => {
      setPayments(data.payments || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Receipts</h1>
        <p className="text-muted-foreground">Payment receipts for verified payments</p>
      </div>
      <Card>
        <CardHeader><CardTitle>All Receipts</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : payments.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No receipts yet</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt #</TableHead>
                  <TableHead>Payment Ref</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Issued</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => {
                  const receipt = p.receipt as Record<string, unknown>;
                  const student = p.student as Record<string, unknown>;
                  if (!receipt) return null;
                  return (
                    <TableRow key={p.id as string}>
                      <TableCell><Badge variant="outline">{receipt.receiptNumber as string}</Badge></TableCell>
                      <TableCell className="font-mono text-sm">{p.referenceNumber as string}</TableCell>
                      <TableCell>{student?.firstName as string} {student?.lastName as string}</TableCell>
                      <TableCell>{formatCurrency(receipt.amount as number)}</TableCell>
                      <TableCell>{formatDate(receipt.issuedAt as string)}</TableCell>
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
