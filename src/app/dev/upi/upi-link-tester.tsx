"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { UPI_APPS, upiAppIntentLink, upiAppLink, upiIntentLink, upiLink } from "@/domain/share";

/**
 * Tries every kind of UPI payment link on a real phone (owner reports, 2026-12-13: Android ignored
 * upi:// links). Each button is numbered so the owner can say which ones open the app with the UPI ID
 * and amount filled in. Nothing is paid unless they confirm in the app. Not linked from the app.
 */
export function UpiLinkTester() {
  const [upiId, setUpiId] = useState("");
  const [rupees, setRupees] = useState("1");
  const amount = Math.round(Number(rupees) * 100) || 100;
  const link = upiLink({ upiId: upiId.trim() || "someone@upi", payee: "PG Manager test", amount, note: "Link test" });
  const kinds = (app: (typeof UPI_APPS)[number]) => [
    { label: "own link", href: upiAppLink(link, app.scheme) },
    { label: "own link, named app (Android)", href: upiAppIntentLink(link, app.scheme, app.androidPackage) },
    { label: "UPI link, named app (Android)", href: upiIntentLink(link, app.androidPackage) },
  ];
  return (
    <main className="mx-auto grid w-full max-w-xl gap-6 px-4 py-8">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">UPI link test</h1>
        <p className="text-sm text-muted-foreground">
          Tap each button on the phone. Note which numbers open the app with the UPI ID and amount filled in, then cancel in the app. Nothing is paid unless you confirm there.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your UPI ID" htmlFor="test-upi">
          <Input id="test-upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </Field>
        <Field label="Amount (₹)" htmlFor="test-amount">
          <Input id="test-amount" inputMode="decimal" value={rupees} onChange={(e) => setRupees(e.target.value)} />
        </Field>
      </div>
      {UPI_APPS.map((app) => (
        <Card key={app.name}>
          <CardHeader>
            <CardTitle>{app.name}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {kinds(app).map((kind, k) => (
              <Button key={kind.label} asChild variant="outline" className="justify-start">
                <a href={kind.href}>
                  {app.name} {k + 1}: {kind.label}
                </a>
              </Button>
            ))}
          </CardContent>
        </Card>
      ))}
      <Card>
        <CardHeader>
          <CardTitle>Any UPI app</CardTitle>
          <CardDescription>The phone chooses the app.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          <Button asChild variant="outline" className="justify-start">
            <a href={link}>Any 1: plain UPI link</a>
          </Button>
          <Button asChild variant="outline" className="justify-start">
            <a href={upiIntentLink(link)}>Any 2: UPI link (Android)</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
