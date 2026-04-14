import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

const badgeSizeClasses = {
  sm: "min-h-6 px-2.5 text-[11px]",
  md: "min-h-7 px-3 text-xs",
} as const;

const badgeVariantClasses = {
  default: "bg-bg-recessed text-text-primary",
  success:
    "border border-[color-mix(in_srgb,var(--success)_28%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--success)_14%,var(--bg-surface))] text-text-primary",
  error:
    "border border-[color-mix(in_srgb,var(--error)_28%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--error)_14%,var(--bg-surface))] text-text-primary",
  warning:
    "border border-[color-mix(in_srgb,var(--warning)_32%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--warning)_14%,var(--bg-surface))] text-text-primary",
} as const;

type BadgeProps = {
  children: ReactNode;
  size?: keyof typeof badgeSizeClasses;
  variant?: keyof typeof badgeVariantClasses;
} & HTMLAttributes<HTMLSpanElement>;

export function Badge({
  children,
  className,
  size = "md",
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-[var(--radius-pill)] font-semibold uppercase tracking-[0.04em]",
        badgeSizeClasses[size],
        badgeVariantClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
