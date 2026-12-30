"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Download } from "lucide-react";

const statusColors: Record<string, "default" | "secondary" | "destructive"> = {
  PENDING: "secondary",
  VERIFIED: "default",
  REJECTED: "destructive",
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Record<string, unknown>[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    fetch(`/api/payments?${params}`).then((r) => r.json()).then((data) => {
      setPayments(data.payments || []);
      setLoading(false);
    });
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
          <p className="text-muted-foreground">View and verify payments</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.open("/api/reports/export?type=payments", "_blank")}>
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
          <Link href="/payments/manual"><Button><Plus className="mr-2 h-4 w-4" /> Manual Entry</Button></Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "")}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Filter by status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="VERIFIED">Verified</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => {
                  const student = p.student as Record<string, unknown>;
                  return (
                    <TableRow key={p.id as string}>
                      <TableCell className="font-mono text-sm">{p.referenceNumber as string}</TableCell>
                      <TableCell>{student?.firstName as string} {student?.lastName as string}</TableCell>
                      <TableCell>{formatCurrency(p.amount as number)}</TableCell>
                      <TableCell>{(p.paymentMethod as string).replace("_", " ")}</TableCell>
                      <TableCell>
                        <Badge variant={statusColors[p.status as string] || "secondary"}>{p.status as string}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(p.paymentDate as string)}</TableCell>
                      <TableCell>
                        <Link href={`/payments/${p.id}`}><Button variant="ghost" size="sm">View</Button></Link>
                      </TableCell>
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
