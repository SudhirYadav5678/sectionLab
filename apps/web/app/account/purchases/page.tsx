import type { Metadata } from "next";
import { Download } from "lucide-react";
import { Button } from "../../../components/button";

export const metadata: Metadata = { title: "Purchases" };

export default function PurchasesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">Account</p>
      <h1 className="font-display text-6xl font-semibold">Purchased sections</h1>
      <div className="mt-8 rounded-card border border-line bg-white p-6">
        <h2 className="font-display text-3xl font-semibold">Downloads appear after verified payment</h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted">Each download request is checked against the current user entitlement and returns a fresh signed URL with a short expiration.</p>
        <Button type="button" className="mt-5" variant="secondary">
          <Download className="size-4" />
          Request signed download
        </Button>
      </div>
    </main>
  );
}
