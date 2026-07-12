import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { AuthForm } from "../../components/auth-form";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-74px)] max-w-6xl place-items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-card border border-line bg-white shadow-quiet lg:grid-cols-[.9fr_1.1fr]">
        <div className="bg-ink p-8 text-white">
          <UserPlus className="size-8 text-highlight" />
          <h1 className="mt-6 font-display text-5xl font-semibold">Create your SectionLab account</h1>
          <p className="mt-4 leading-7 text-white/70">Accounts keep purchases, licenses, version history, and secure downloads tied to the right customer.</p>
        </div>
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
