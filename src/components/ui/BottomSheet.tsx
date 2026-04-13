"use client";

import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

import { BOTTOM_SHEET_DISMISS_THRESHOLD_PX } from "@/lib/constants";
import { Button } from "@/components/ui/Button";

type BottomSheetProps = {
  children: ReactNode;
  description?: string;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
};

function useBottomSheetLifecycle(
  dialogRef: RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void,
) {
  useEffect(() => {
    if (!open) {
      return;
    }

    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveElement?.focus();
    };
  }, [dialogRef, onClose, open]);
}

function BottomSheetHeader({
  description,
  descriptionId,
  onClose,
  title,
  titleId,
}: {
  description?: string;
  descriptionId: string;
  onClose: () => void;
  title: string;
  titleId: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
      <div>
        <h2
          id={titleId}
          className="text-2xl font-semibold tracking-[-0.01em] text-text-primary"
        >
          {title}
        </h2>
        {description ? (
          <p id={descriptionId} className="mt-2 text-sm leading-6 text-text-secondary">
            {description}
          </p>
        ) : null}
      </div>
      <Button
        aria-label="Dismiss sheet"
        variant="ghost"
        size="sm"
        onClick={onClose}
        className="shrink-0"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

function BottomSheetFooter({ footer }: { footer?: ReactNode }) {
  if (!footer) {
    return null;
  }

  return <div className="border-t border-border-subtle px-5 py-4">{footer}</div>;
}

function BottomSheetBackdrop({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      aria-hidden="true"
      data-testid="bottom-sheet-backdrop"
      className="absolute inset-0 bg-slate-950/28"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
    />
  );
}

function BottomSheetPanel({
  children,
  description,
  descriptionId,
  footer,
  onClose,
  title,
  titleId,
}: BottomSheetProps & {
  descriptionId: string;
  titleId: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useBottomSheetLifecycle(dialogRef, true, onClose);

  return (
    <div className="fixed inset-0 z-[60]">
      <BottomSheetBackdrop onClose={onClose} />
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-w-3xl flex-col rounded-t-[28px] border border-border-subtle bg-bg-surface shadow-[var(--shadow-sheet)]"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.12}
        onClick={(event) => event.stopPropagation()}
        onDragEnd={(_, info) => {
          if (info.offset.y > BOTTOM_SHEET_DISMISS_THRESHOLD_PX) {
            onClose();
          }
        }}
      >
        <div className="mx-auto mt-3 h-1.5 w-14 rounded-full bg-border-subtle" />
        <BottomSheetHeader
          description={description}
          descriptionId={descriptionId}
          onClose={onClose}
          title={title}
          titleId={titleId}
        />
        <div className="max-h-[70vh] overflow-y-auto px-5 pb-5">{children}</div>
        <BottomSheetFooter footer={footer} />
      </motion.div>
    </div>
  );
}

export function BottomSheet({
  children,
  description,
  footer,
  onClose,
  open,
  title,
}: BottomSheetProps) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <BottomSheetPanel
          description={description}
          descriptionId={descriptionId}
          footer={footer}
          onClose={onClose}
          open={open}
          title={title}
          titleId={titleId}
        >
          {children}
        </BottomSheetPanel>
      ) : null}
    </AnimatePresence>
  );
}
