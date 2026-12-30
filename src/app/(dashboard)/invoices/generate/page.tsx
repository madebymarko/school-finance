"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Option { id: string; name: string; }
interface AcademicYear extends Option { terms: Option[]; }

export default function GenerateInvoicesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [grades, setGrades] = useState<Option[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [form, setForm] = useState({ gradeId: "", academicYearId: "", termId: "", dueDate: "" });

  useEffect(() => {
    Promise.all([
      fetch("/api/grades").then((r) => r.json()),
      fetch("/api/academic-years").then((r) => r.json()),
    ]).then(([g, y]) => { setGrades(g); setYears(y); });
  }, []);

  const selectedYear = years.find((y) => y.id === form.academicYearId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const res = await fetch("/api/invoices/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    setLoading(false);

    if (res.ok) {
      setResult(data.message);
      setTimeout(() => router.push("/invoices"), 2000);
    } else {
      setResult(data.error);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Generate Invoices</h1>
      <Card>
        <CardHeader><CardTitle>Bulk Invoice Generation</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Grade</Label>
              <Select value={form.gradeId} onValueChange={(v) => setForm({ ...form, gradeId: v ?? "" })}>
                <SelectTrigger><SelectValue placeholder="Select grade" /></SelectTrigger>
                <SelectContent>{grades.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Academic Year</Label>
              <Select value={form.academicYearId} onValueChange={(v) => setForm({ ...form, academicYearId: v ?? "", termId: "" })}>
                <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>{years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Term</Label>
              <Select value={form.termId} onValueChange={(v) => setForm({ ...form, termId: v ?? "" })}>
                <SelectTrigger><SelectValue placeholder="Select term" /></SelectTrigger>
                <SelectContent>
                  {(selectedYear?.terms || []).map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
            </div>
            {result && (
              <div className={`rounded-md p-3 text-sm ${result.includes("Generated") ? "bg-green-50 text-green-800" : "bg-destructive/10 text-destructive"}`}>
                {result}
              </div>
            )}
            <Button type="submit" disabled={loading}>{loading ? "Generating..." : "Generate Invoices"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
