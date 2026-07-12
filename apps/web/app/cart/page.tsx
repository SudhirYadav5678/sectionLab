import type { Metadata } from "next";
import { ButtonLink } from "../../components/button";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-6xl font-semibold">Cart</h1>
      <div className="mt-8 rounded-card border border-line bg-white p-8">
        <h2 className="font-display text-3xl font-semibold">Your cart is ready for secure checkout wiring</h2>
        <p className="mt-3 leading-7 text-muted">The backend recalculates prices from PostgreSQL before creating a Stripe Checkout Session, so browser-sent totals are ignored.</p>
        <ButtonLink href="/sections" className="mt-5">Browse sections</ButtonLink>
      </div>
    </main>
  );
}
