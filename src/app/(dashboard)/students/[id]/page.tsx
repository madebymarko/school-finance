"use client";

import { useState, useEffect, use } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [student, setStudent] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch(`/api/students/${id}`).then((r) => r.json()).then(setStudent);
  }, [id]);

  if (!student) return <p className="text-center py-8 text-muted-foreground">Loading...</p>;

  const s = student as Record<string, unknown>;
  const invoices = (s.invoices || []) as Record<string, unknown>[];
  const parents = (s.parents || []) as Record<string, unknown>[];
  const grade = s.grade as Record<string, unknown>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{s.firstName as string} {s.lastName as string}</h1>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="outline">{s.admissionNo as string}</Badge>
          <Badge>{(grade?.name as string) || ""}</Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Student Info</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Date of Birth:</span> {s.dateOfBirth ? formatDate(s.dateOfBirth as string) : "N/A"}</p>
            <p><span className="text-muted-foreground">Enrolled:</span> {formatDate(s.enrolledAt as string)}</p>
            <p><span className="text-muted-foreground">Status:</span> {s.isActive ? "Active" : "Inactive"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Parents / Guardians</CardTitle></CardHeader>
          <CardContent>
            {parents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No parents linked</p>
            ) : (
              <div className="space-y-2">
                {parents.map((sp: Record<string, unknown>) => {
                  const p = sp.parent as Record<string, unknown>;
                  const u = p?.user as Record<string, unknown>;
                  return (
                    <div key={sp.id as string} className="text-sm">
                      <p className="font-medium">{u?.name as string}</p>
                      <p className="text-muted-foreground">{u?.email as string}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Invoices</CardTitle></CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invoices yet</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv: Record<string, unknown>) => (
                  <TableRow key={inv.id as string}>
                    <TableCell>{inv.invoiceNumber as string}</TableCell>
                    <TableCell>{formatCurrency(inv.totalAmount as number)}</TableCell>
                    <TableCell>{formatCurrency(inv.balance as number)}</TableCell>
                    <TableCell><Badge variant="secondary">{inv.status as string}</Badge></TableCell>
                    <TableCell>{formatDate(inv.dueDate as string)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
