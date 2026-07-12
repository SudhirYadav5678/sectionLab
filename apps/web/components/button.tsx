import type { ButtonHTMLAttributes, AnchorHTMLAttributes } from "react";
import { cn } from "@sectionlab/ui";

const variants = {
  primary: "bg-accent text-white hover:bg-accent-dark border-accent",
  secondary: "bg-white text-ink hover:bg-paper border-line",
  ghost: "bg-transparent text-ink hover:bg-white border-transparent"
};

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) {
  return (
    <button
      className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-4 py-2 text-sm font-semibold transition", variants[variant], className)}
      {...props}
    />
  );
}

export function ButtonLink({
  className,
  variant = "primary",
  href,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: keyof typeof variants; href: string }) {
  return (
    <a
      href={href}
      className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-4 py-2 text-sm font-semibold transition", variants[variant], className)}
      {...props}
    />
  );
}
