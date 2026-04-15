"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";

export default function FeeStructuresPage() {
  const [structures, setStructures] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fee-structures").then((r) => r.json()).then((data) => {
      setStructures(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fee Structures</h1>
          <p className="text-muted-foreground">Define fees per grade and term</p>
        </div>
        <Link href="/fee-structures/new"><Button><Plus className="mr-2 h-4 w-4" /> New Structure</Button></Link>
      </div>
      <Card>
        <CardHeader />
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : structures.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No fee structures defined yet</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {structures.map((s) => (
                  <TableRow key={s.id as string}>
                    <TableCell className="font-medium">{s.name as string}</TableCell>
                    <TableCell>{(s.grade as Record<string, unknown>)?.name as string}</TableCell>
                    <TableCell>{(s.academicYear as Record<string, unknown>)?.name as string}</TableCell>
                    <TableCell>{(s.term as Record<string, unknown>)?.name as string}</TableCell>
                    <TableCell>{formatCurrency(s.totalAmount as number)}</TableCell>
                    <TableCell>
                      <Link href={`/fee-structures/${s.id}`}><Button variant="ghost" size="sm">Edit</Button></Link>
                    </TableCell>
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
