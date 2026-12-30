"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then(setSettings);
  }, []);

  const handleSave = async () => {
    setLoading(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setLoading(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <Link href="/register" className="text-sm font-medium text-primary hover:underline">
          Add a staff account
        </Link>
      </div>

      <Tabs defaultValue="school">
        <TabsList>
          <TabsTrigger value="school">School Info</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>
        <TabsContent value="school" className="mt-4">
          <Card>
            <CardHeader><CardTitle>School Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>School Name</Label>
                <Input value={(settings.schoolName as string) || ""} onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input value={(settings.address as string) || ""} onChange={(e) => setSettings({ ...settings, address: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={(settings.phone as string) || ""} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={(settings.email as string) || ""} onChange={(e) => setSettings({ ...settings, email: e.target.value })} />
                </div>
              </div>
              <Button onClick={handleSave} disabled={loading}>{loading ? "Saving..." : saved ? "Saved!" : "Save Changes"}</Button>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="billing" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Billing Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Input value={(settings.currency as string) || "USD"} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Invoice Prefix</Label>
                  <Input value={(settings.invoicePrefix as string) || "INV"} onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Receipt Prefix</Label>
                  <Input value={(settings.receiptPrefix as string) || "RCT"} onChange={(e) => setSettings({ ...settings, receiptPrefix: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Payment Prefix</Label>
                  <Input value={(settings.paymentPrefix as string) || "PAY"} onChange={(e) => setSettings({ ...settings, paymentPrefix: e.target.value })} />
                </div>
              </div>
              <Button onClick={handleSave} disabled={loading}>{loading ? "Saving..." : saved ? "Saved!" : "Save Changes"}</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
