"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CheckCircle, XCircle } from "lucide-react";

export default function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [payment, setPayment] = useState<Record<string, unknown> | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/payments/${id}`).then((r) => r.json()).then(setPayment);
  }, [id]);

  const handleVerify = async (action: "VERIFY" | "REJECT") => {
    setLoading(true);
    const res = await fetch(`/api/payments/${id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, rejectionReason: action === "REJECT" ? rejectionReason : undefined }),
    });
    if (res.ok) router.push("/payments");
    else setLoading(false);
  };

  if (!payment) return <p className="text-center py-8">Loading...</p>;

  const student = payment.student as Record<string, unknown>;
  const invoice = payment.invoice as Record<string, unknown>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{payment.referenceNumber as string}</h1>
        <Badge variant={payment.status === "VERIFIED" ? "default" : payment.status === "REJECTED" ? "destructive" : "secondary"}>
          {payment.status as string}
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Payment Details</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-muted-foreground">Amount:</span> {formatCurrency(payment.amount as number)}</p>
            <p><span className="text-muted-foreground">Method:</span> {(payment.paymentMethod as string).replace("_", " ")}</p>
            <p><span className="text-muted-foreground">Date:</span> {formatDate(payment.paymentDate as string)}</p>
            <p><span className="text-muted-foreground">Student:</span> {student?.firstName as string} {student?.lastName as string}</p>
            <p><span className="text-muted-foreground">Invoice:</span> {invoice?.invoiceNumber as string}</p>
            {!!payment.notes && <p><span className="text-muted-foreground">Notes:</span> {payment.notes as string}</p>}
          </CardContent>
        </Card>

        {!!payment.bankSlipUrl && (
          <Card>
            <CardHeader><CardTitle>Bank Slip</CardTitle></CardHeader>
            <CardContent>
              <div className="rounded-md border p-2">
                <img src={payment.bankSlipUrl as string} alt="Bank slip" className="max-h-64 w-full object-contain" />
              </div>
              {!!payment.ocrConfidence && (
                <div className="mt-3 space-y-1 text-sm">
                  <p><span className="text-muted-foreground">OCR Confidence:</span> {Math.round(payment.ocrConfidence as number)}%</p>
                  {!!payment.ocrExtractedAmount && <p><span className="text-muted-foreground">Extracted Amount:</span> {formatCurrency(payment.ocrExtractedAmount as number)}</p>}
                  {!!payment.ocrExtractedRef && <p><span className="text-muted-foreground">Extracted Ref:</span> {payment.ocrExtractedRef as string}</p>}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {payment.status === "PENDING" && (
        <Card>
          <CardHeader><CardTitle>Verification</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Rejection Reason (if rejecting)</Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejection..."
              />
            </div>
            <div className="flex gap-4">
              <Button onClick={() => handleVerify("VERIFY")} disabled={loading} className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="mr-2 h-4 w-4" /> Verify Payment
              </Button>
              <Button onClick={() => handleVerify("REJECT")} disabled={loading} variant="destructive">
                <XCircle className="mr-2 h-4 w-4" /> Reject Payment
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
