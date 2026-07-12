"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, LogIn, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { loginSchema, registerSchema } from "@sectionlab/shared";
import { Button } from "./button";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type Mode = "signin" | "signup";
type AuthPayload = z.infer<typeof loginSchema> & Partial<z.infer<typeof registerSchema>>;

async function getCsrfToken() {
  const response = await fetch(`${apiUrl}/api/auth/csrf`, {
    credentials: "include"
  });
  if (!response.ok) {
    throw new Error("Could not start a secure auth session. Make sure the API is running on port 4000.");
  }
  const envelope = (await response.json()) as { data: { csrfToken: string } };
  return envelope.data.csrfToken;
}

async function submitAuth(mode: Mode, values: AuthPayload) {
  const csrfToken = await getCsrfToken();
  const response = await fetch(`${apiUrl}/api/auth/${mode === "signup" ? "register" : "login"}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": csrfToken
    },
    body: JSON.stringify(
      mode === "signup"
        ? { email: values.email, password: values.password, name: values.name }
        : { email: values.email, password: values.password, mfaCode: values.mfaCode || undefined }
    )
  });

  const envelope = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!response.ok) {
    throw new Error(envelope?.error?.message ?? "Authentication failed.");
  }
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const schema = mode === "signup" ? registerSchema : loginSchema;
  const form = useForm<AuthPayload>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      name: "",
      mfaCode: ""
    }
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await submitAuth(mode, values);
      router.push("/account/purchases");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed.");
    }
  });

  const isSignup = mode === "signup";

  return (
    <form onSubmit={onSubmit} className="grid gap-4 p-8">
      {isSignup ? (
        <label className="grid gap-2 text-sm font-semibold">
          Name
          <input {...form.register("name")} autoComplete="name" className="h-11 rounded-control border border-line px-3 font-normal" />
        </label>
      ) : null}
      <label className="grid gap-2 text-sm font-semibold">
        Email
        <input {...form.register("email")} type="email" autoComplete="email" className="h-11 rounded-control border border-line px-3 font-normal" />
        {form.formState.errors.email ? <span className="text-xs text-red-700">{form.formState.errors.email.message}</span> : null}
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        Password
        <input {...form.register("password")} type="password" autoComplete={isSignup ? "new-password" : "current-password"} className="h-11 rounded-control border border-line px-3 font-normal" />
        {form.formState.errors.password ? <span className="text-xs text-red-700">{form.formState.errors.password.message}</span> : null}
      </label>
      {!isSignup ? (
        <label className="grid gap-2 text-sm font-semibold">
          Admin MFA code
          <input {...form.register("mfaCode")} inputMode="numeric" autoComplete="one-time-code" className="h-11 rounded-control border border-line px-3 font-normal" placeholder="Required for admins" />
        </label>
      ) : null}
      {error ? (
        <div className="flex gap-2 rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? <Loader2 className="size-4 animate-spin" /> : isSignup ? <UserPlus className="size-4" /> : <LogIn className="size-4" />}
        {isSignup ? "Create account" : "Sign in"}
      </Button>
      <p className="text-sm leading-6 text-muted">
        {isSignup ? "Already have an account? " : "Need an account? "}
        <a className="font-semibold text-accent underline-offset-4 hover:underline" href={isSignup ? "/signin" : "/signup"}>
          {isSignup ? "Sign in" : "Create one"}
        </a>
      </p>
    </form>
  );
}
