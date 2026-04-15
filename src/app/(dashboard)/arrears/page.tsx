"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate, daysBetween } from "@/lib/utils";
import { AlertTriangle, Send, Download } from "lucide-react";

export default function ArrearsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch("/api/arrears").then((r) => r.json()).then(setData);
  }, []);

  const handleSendReminders = async (level: string) => {
    setSending(true);
    await fetch("/api/arrears/reminders/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level }),
    });
    setSending(false);
  };

  if (!data) return <p className="text-center py-8">Loading...</p>;

  const summary = data.summary as Record<string, unknown>;
  const invoices = (data.invoices || []) as Record<string, unknown>[];
  const byGrade = (summary?.byGrade || []) as Record<string, unknown>[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Arrears</h1>
          <p className="text-muted-foreground">Monitor overdue payments</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.open("/api/reports/export?type=arrears", "_blank")}>
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
          <Link href="/arrears/reminders"><Button variant="outline">Reminder History</Button></Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Students with Arrears</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{summary?.totalStudents as number}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Overdue Invoices</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{summary?.totalInvoices as number}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Arrears</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-destructive">{formatCurrency(summary?.totalArrears as number)}</div></CardContent>
        </Card>
      </div>

      {byGrade.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Arrears by Grade</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grade</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Total Arrears</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {byGrade.map((g) => (
                  <TableRow key={g.gradeName as string}>
                    <TableCell className="font-medium">{g.gradeName as string}</TableCell>
                    <TableCell>{g.count as number}</TableCell>
                    <TableCell className="text-destructive">{formatCurrency(g.totalArrears as number)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Overdue Invoices</CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleSendReminders("GENTLE")} disabled={sending}>
                <Send className="mr-1 h-3 w-3" /> Gentle
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleSendReminders("FIRM")} disabled={sending}>
                <Send className="mr-1 h-3 w-3" /> Firm
              </Button>
              <Button size="sm" variant="destructive" onClick={() => handleSendReminders("FINAL")} disabled={sending}>
                <AlertTriangle className="mr-1 h-3 w-3" /> Final
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Days Overdue</TableHead>
                <TableHead>Last Reminder</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => {
                const student = inv.student as Record<string, unknown>;
                const grade = student?.grade as Record<string, unknown>;
                const reminders = (inv.reminders || []) as Record<string, unknown>[];
                const daysOverdue = daysBetween(new Date(inv.dueDate as string), new Date());

                return (
                  <TableRow key={inv.id as string}>
                    <TableCell className="font-medium">{student?.firstName as string} {student?.lastName as string}</TableCell>
                    <TableCell>{grade?.name as string}</TableCell>
                    <TableCell>{inv.invoiceNumber as string}</TableCell>
                    <TableCell className="text-destructive font-medium">{formatCurrency(inv.balance as number)}</TableCell>
                    <TableCell>
                      <Badge variant={daysOverdue > 30 ? "destructive" : "secondary"}>{daysOverdue} days</Badge>
                    </TableCell>
                    <TableCell>{reminders[0] ? formatDate((reminders[0] as Record<string, unknown>).sentAt as string) : "None"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
