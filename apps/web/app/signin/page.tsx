import type { Metadata } from "next";
import { LockKeyhole } from "lucide-react";
import { AuthForm } from "../../components/auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-74px)] max-w-6xl place-items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-card border border-line bg-white shadow-quiet lg:grid-cols-[.9fr_1.1fr]">
        <div className="bg-ink p-8 text-white">
          <LockKeyhole className="size-8 text-highlight" />
          <h1 className="mt-6 font-display text-5xl font-semibold">Secure account access</h1>
          <p className="mt-4 leading-7 text-white/70">Checkout requires a verified account so purchased source packages are delivered through entitlement checks.</p>
        </div>
        <AuthForm mode="signin" />
      </div>
    </main>
  );
}
