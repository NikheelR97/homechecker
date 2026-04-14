"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { invariant } from "@/lib/assert";
import { cn } from "@/lib/utils";

const buttonSizeClasses = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-5 text-[15px]",
} as const;

const buttonVariantClasses = {
  primary:
    "bg-accent-hover text-white shadow-[var(--shadow-card)] hover:bg-[color-mix(in_srgb,var(--accent-hover)_88%,black)] focus-visible:outline-accent",
  secondary:
    "border border-border-subtle bg-bg-surface text-text-primary hover:bg-bg-recessed focus-visible:outline-border-subtle",
  ghost:
    "bg-transparent text-text-secondary hover:bg-bg-recessed hover:text-text-primary focus-visible:outline-border-subtle",
} as const;

type ButtonProps = {
  children?: ReactNode;
  loading?: boolean;
  size?: keyof typeof buttonSizeClasses;
  variant?: keyof typeof buttonVariantClasses;
} & ButtonHTMLAttributes<HTMLButtonElement>;

function hasAccessibleName(
  children: ReactNode,
  buttonProps: ButtonHTMLAttributes<HTMLButtonElement>,
) {
  return Boolean(children) || Boolean(buttonProps["aria-label"]) || Boolean(buttonProps["aria-labelledby"]);
}

function renderButtonLabel(children?: ReactNode) {
  if (!children) {
    return null;
  }

  return <span>{children}</span>;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      children,
      className,
      disabled = false,
      loading = false,
      size = "md",
      type = "button",
      variant = "primary",
      ...buttonProps
    },
    ref,
  ) {
    invariant(hasAccessibleName(children, buttonProps), "Button requires visible text or an accessible label");

    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-[var(--radius-input)] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-bg-recessed disabled:text-text-disabled disabled:shadow-none",
          buttonSizeClasses[size],
          buttonVariantClasses[variant],
          className,
        )}
        aria-busy={loading || undefined}
        disabled={isDisabled}
        {...buttonProps}
      >
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
        {renderButtonLabel(children)}
      </button>
    );
  },
);
