import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

const badgeSizeClasses = {
  sm: "min-h-6 px-2.5 text-[11px]",
  md: "min-h-7 px-3 text-xs",
} as const;

const badgeVariantClasses = {
  default: "bg-bg-recessed text-text-secondary",
  success:
    "bg-[color-mix(in_srgb,var(--success)_16%,var(--bg-surface))] text-success",
  error: "bg-[color-mix(in_srgb,var(--error)_16%,var(--bg-surface))] text-error",
  warning:
    "bg-[color-mix(in_srgb,var(--warning)_18%,var(--bg-surface))] text-warning",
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
