"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ParentInvoicesPage() {
  const [invoices, setInvoices] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/invoices").then((r) => r.json()).then((data) => {
      setInvoices(data.invoices || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">My Invoices</h1>
      <Card>
        <CardHeader><CardTitle>Fee Invoices</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => {
                  const student = inv.student as Record<string, unknown>;
                  return (
                    <TableRow key={inv.id as string}>
                      <TableCell className="font-mono">{inv.invoiceNumber as string}</TableCell>
                      <TableCell>{student?.firstName as string} {student?.lastName as string}</TableCell>
                      <TableCell>{formatCurrency(inv.totalAmount as number)}</TableCell>
                      <TableCell>{formatCurrency(inv.paidAmount as number)}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(inv.balance as number)}</TableCell>
                      <TableCell><Badge variant={inv.status === "PAID" ? "default" : "secondary"}>{inv.status as string}</Badge></TableCell>
                      <TableCell>{formatDate(inv.dueDate as string)}</TableCell>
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
