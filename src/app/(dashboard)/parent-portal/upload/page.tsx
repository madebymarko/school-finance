"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, CheckCircle } from "lucide-react";

export default function ParentUploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [invoiceId, setInvoiceId] = useState("");
  const [invoices, setInvoices] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch("/api/invoices").then((r) => r.json()).then((data) => {
      const unpaid = (data.invoices || []).filter((i: Record<string, unknown>) =>
        ["SENT", "PARTIAL", "OVERDUE"].includes(i.status as string)
      );
      setInvoices(unpaid);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !invoiceId) return;
    setLoading(true);

    const selectedInv = invoices.find((i) => i.id === invoiceId) as Record<string, unknown>;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("invoiceId", invoiceId);
    formData.append("studentId", (selectedInv?.studentId as string) || "");

    const res = await fetch("/api/payments/upload", { method: "POST", body: formData });
    setLoading(false);

    if (res.ok) setSuccess(true);
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
        <h2 className="mt-4 text-2xl font-bold">Payment Submitted!</h2>
        <p className="mt-2 text-muted-foreground">Your payment slip has been uploaded and is pending verification by the school.</p>
        <Button className="mt-6" onClick={() => router.push("/parent-portal/payments")}>View My Payments</Button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Upload Payment Slip</h1>
      <Card>
        <CardHeader><CardTitle>Submit Bank Payment Slip</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Select Invoice to Pay</Label>
              <Select value={invoiceId} onValueChange={(v) => setInvoiceId(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Choose an invoice" /></SelectTrigger>
                <SelectContent>
                  {invoices.map((inv) => {
                    const student = inv.student as Record<string, unknown>;
                    return (
                      <SelectItem key={inv.id as string} value={inv.id as string}>
                        {inv.invoiceNumber as string} — Balance: ${parseFloat((inv.balance as string) || "0").toFixed(2)}
                        {student ? ` (${student.firstName} ${student.lastName})` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Payment Slip (Photo/Scan)</Label>
              <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              <p className="text-xs text-muted-foreground">Upload a clear photo or scan of your bank deposit/transfer slip</p>
            </div>
            <Button type="submit" disabled={loading || !file || !invoiceId} className="w-full">
              <Upload className="mr-2 h-4 w-4" /> {loading ? "Uploading..." : "Submit Payment"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
