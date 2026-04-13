"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { motion } from "framer-motion";

import { invariant } from "@/lib/assert";
import { INPUT_ERROR_SHAKE_DISTANCE_PX } from "@/lib/constants";
import { cn } from "@/lib/utils";

function buildDescribedBy(helperId?: string, errorId?: string) {
  return [helperId, errorId].filter(Boolean).join(" ") || undefined;
}

type InputProps = {
  error?: string;
  helperText?: ReactNode;
  label?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "size">;

function hasInputLabel(
  label: ReactNode,
  inputProps: Omit<InputHTMLAttributes<HTMLInputElement>, "size">,
) {
  return Boolean(label) || Boolean(inputProps["aria-label"]) || Boolean(inputProps["aria-labelledby"]);
}

function buildInputAnimation(error?: string) {
  if (!error) {
    return { x: 0 };
  }

  return {
    x: [
      0,
      -INPUT_ERROR_SHAKE_DISTANCE_PX,
      INPUT_ERROR_SHAKE_DISTANCE_PX,
      0,
    ],
  };
}

function FieldMessage({
  error,
  errorId,
  helperId,
  helperText,
}: {
  error?: string;
  errorId?: string;
  helperId?: string;
  helperText?: ReactNode;
}) {
  if (error) {
    return (
      <p id={errorId} className="text-sm font-medium text-error">
        {error}
      </p>
    );
  }

  if (!helperText) {
    return null;
  }

  return (
    <p id={helperId} className="text-sm text-text-secondary">
      {helperText}
    </p>
  );
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, error, helperText, id, label, ...inputProps },
  ref,
) {
  invariant(hasInputLabel(label, inputProps), "Input requires a label or aria-label");

  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const helperId = helperText && !error ? `${inputId}-helper` : undefined;

  return (
    <motion.div
      animate={buildInputAnimation(error)}
      transition={{ duration: 0.24, ease: "easeOut" }}
      className="space-y-2"
    >
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-text-primary"
        >
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        className={cn(
          "w-full rounded-[var(--radius-input)] border bg-bg-recessed px-3 py-3 text-[15px] text-text-primary outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-text-secondary focus:border-accent focus:bg-bg-surface focus:ring-4 focus:ring-[color-mix(in_srgb,var(--accent)_16%,transparent)] disabled:cursor-not-allowed disabled:border-border-subtle disabled:bg-bg-base disabled:text-text-disabled",
          error ? "border-error" : "border-border-subtle",
          className,
        )}
        aria-describedby={buildDescribedBy(helperId, errorId)}
        aria-invalid={Boolean(error)}
        disabled={inputProps.disabled}
        {...inputProps}
      />
      <FieldMessage
        error={error}
        errorId={errorId}
        helperId={helperId}
        helperText={helperText}
      />
    </motion.div>
  );
});
