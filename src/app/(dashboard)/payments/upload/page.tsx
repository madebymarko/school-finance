"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload } from "lucide-react";

export default function UploadPaymentPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [invoiceId, setInvoiceId] = useState("");
  const [invoices, setInvoices] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch("/api/invoices?status=SENT&status=PARTIAL&status=OVERDUE")
      .then((r) => r.json())
      .then((data) => setInvoices(data.invoices || []));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !invoiceId) return;

    setLoading(true);
    const selectedInv = invoices.find((i) => (i.id as string) === invoiceId) as Record<string, unknown>;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("invoiceId", invoiceId);
    formData.append("studentId", (selectedInv?.studentId as string) || "");

    const res = await fetch("/api/payments/upload", { method: "POST", body: formData });
    const data = await res.json();
    setLoading(false);

    if (res.ok) {
      setResult(data);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Upload Payment Slip</h1>

      <Card>
        <CardHeader><CardTitle>Bank Slip Upload</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Select Invoice</Label>
              <Select value={invoiceId} onValueChange={(v) => setInvoiceId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select invoice" /></SelectTrigger>
                <SelectContent>
                  {invoices.map((inv) => {
                    const student = inv.student as Record<string, unknown>;
                    return (
                      <SelectItem key={inv.id as string} value={inv.id as string}>
                        {inv.invoiceNumber as string} — {student?.firstName as string} {student?.lastName as string}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Payment Slip Image</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <Button type="submit" disabled={loading || !file || !invoiceId}>
              <Upload className="mr-2 h-4 w-4" /> {loading ? "Processing..." : "Upload & Process OCR"}
            </Button>
          </form>

          {result && (
            <div className="mt-6 rounded-md bg-green-50 p-4">
              <p className="font-medium text-green-800">Payment submitted for verification!</p>
              <p className="text-sm text-green-600 mt-1">
                Reference: {(result.payment as Record<string, unknown>)?.referenceNumber as string}
              </p>
              <Button variant="outline" className="mt-3" onClick={() => router.push("/payments")}>
                View Payments
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
