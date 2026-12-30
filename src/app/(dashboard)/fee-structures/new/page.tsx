"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";

interface Option { id: string; name: string; }
interface AcademicYear extends Option { terms: Option[]; }

export default function NewFeeStructurePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [grades, setGrades] = useState<Option[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [form, setForm] = useState({ name: "", gradeId: "", academicYearId: "", termId: "" });
  const [items, setItems] = useState([{ feeCategoryId: "", amount: 0 }]);

  useEffect(() => {
    Promise.all([
      fetch("/api/grades").then((r) => r.json()),
      fetch("/api/academic-years").then((r) => r.json()),
      fetch("/api/fee-structures").then(() =>
        fetch("/api/settings").then((r) => r.json())
      ),
    ]).then(([g, y]) => { setGrades(g); setYears(y); });

    // Fetch fee categories from a simple endpoint or hardcode the 3 fixed ones
    // For now, we'll fetch from the prisma-seeded categories
    fetch("/api/grades").then(() => {
      // Categories are seeded: Tuition, Levy, Activities — we'll use a dedicated approach
      setCategories([
        { id: "tuition", name: "Tuition" },
        { id: "levy", name: "Levy" },
        { id: "activities", name: "Activities" },
      ]);
    });
  }, []);

  // We need actual category IDs from the DB
  useEffect(() => {
    fetch("/api/fee-structures")
      .then((r) => r.json())
      .then((structures: Record<string, unknown>[]) => {
        if (structures.length > 0) {
          const feeItems = (structures[0].feeItems || []) as Record<string, unknown>[];
          const cats = feeItems.map((fi) => fi.feeCategory as Option).filter(Boolean);
          if (cats.length > 0) setCategories(cats);
        }
      });
  }, []);

  const selectedYear = years.find((y) => y.id === form.academicYearId);
  const total = items.reduce((s, i) => s + (i.amount || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/fee-structures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, feeItems: items }),
    });
    if (res.ok) router.push("/fee-structures");
    else setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">New Fee Structure</h1>
      <Card>
        <CardHeader><CardTitle>Fee Structure Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Grade 1 Term 1 2026 Fees" required />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Grade</Label>
                <Select value={form.gradeId} onValueChange={(v) => setForm({ ...form, gradeId: v ?? "" })}><SelectTrigger><SelectValue placeholder="Grade" /></SelectTrigger><SelectContent>{grades.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>Year</Label>
                <Select value={form.academicYearId} onValueChange={(v) => setForm({ ...form, academicYearId: v ?? "", termId: "" })}><SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger><SelectContent>{years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="space-y-2"><Label>Term</Label>
                <Select value={form.termId} onValueChange={(v) => setForm({ ...form, termId: v ?? "" })}><SelectTrigger><SelectValue placeholder="Term" /></SelectTrigger><SelectContent>{(selectedYear?.terms || []).map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Fee Items</Label>
              {items.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Select value={item.feeCategoryId} onValueChange={(v) => { const n = [...items]; n[i].feeCategoryId = v ?? ""; setItems(n); }}>
                    <SelectTrigger className="flex-1"><SelectValue placeholder="Category" /></SelectTrigger>
                    <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="number" step="0.01" min="0" className="w-32" value={item.amount || ""} onChange={(e) => { const n = [...items]; n[i].amount = parseFloat(e.target.value) || 0; setItems(n); }} placeholder="Amount" />
                  {items.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => setItems(items.filter((_, j) => j !== i))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => setItems([...items, { feeCategoryId: "", amount: 0 }])}>
                <Plus className="mr-1 h-3 w-3" /> Add Item
              </Button>
              <p className="text-sm font-medium">Total: {formatCurrency(total)}</p>
            </div>

            <Button type="submit" disabled={loading}>{loading ? "Creating..." : "Create Fee Structure"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
