import type { Metadata } from "next";
import { Activity, Archive, DollarSign, PackageCheck, Shield, type LucideIcon } from "lucide-react";
import { AdminDraftForm } from "../../components/admin-draft-form";

export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminPage() {
  const metrics: Array<{ label: string; value: string; Icon: LucideIcon }> = [
    { label: "Total sections", value: "12", Icon: PackageCheck },
    { label: "Published", value: "8", Icon: Shield },
    { label: "Revenue", value: "$4,180", Icon: DollarSign },
    { label: "Preview failures", value: "1", Icon: Activity },
    { label: "Archived", value: "2", Icon: Archive }
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">Administrator</p>
          <h1 className="font-display text-6xl font-semibold">Marketplace operations</h1>
        </div>
        <p className="max-w-xl text-sm leading-6 text-muted">All admin routes are protected by Express RBAC and mandatory admin MFA. Hiding this page is not treated as authorization.</p>
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-5">
        {metrics.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-card border border-line bg-white p-4">
            <Icon className="size-5 text-accent" />
            <p className="mt-4 font-mono text-2xl font-semibold">{value}</p>
            <p className="text-sm text-muted">{label}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="rounded-card border border-line bg-white p-5">
          <h2 className="font-display text-4xl font-semibold">Section management</h2>
          <div className="mt-5 overflow-hidden rounded-control border border-line">
            {["Create draft", "Upload source ZIP", "Build preview", "Approve preview", "Publish"].map((action) => (
              <div key={action} className="flex items-center justify-between border-b border-line px-4 py-3 last:border-b-0">
                <span>{action}</span>
                <span className="font-mono text-xs uppercase tracking-[.12em] text-muted">Admin only</span>
              </div>
            ))}
          </div>
        </div>
        <AdminDraftForm />
      </section>
    </main>
  );
}
