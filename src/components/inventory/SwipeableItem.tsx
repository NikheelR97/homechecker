"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";

import {
  SWIPE_DECREMENT_THRESHOLD_PX,
  SWIPE_DELETE_THRESHOLD_PX,
  SWIPE_INCREMENT_THRESHOLD_PX,
} from "@/lib/constants";
import { decideDragAction, type SwipeAction } from "@/lib/swipe";
import type { InventoryItem } from "@/types";
import { ItemCard } from "@/components/inventory/ItemCard";

type SwipeableItemProps = {
  item: InventoryItem;
  onDecrement: () => Promise<void>;
  onDelete: () => Promise<void>;
  onEdit: () => void;
  onIncrement: () => Promise<void>;
};

const DRAG_BOUND_PX = 300;
const HAPTIC_MS = 10;
const REVEAL_FADE_PX = 20;
const SNAP_STIFFNESS = 300;
const SNAP_DAMPING = 30;

function safeVibrate(ms: number) {
  navigator.vibrate?.(ms);
}

function RightIncrementReveal({ opacity }: { opacity: MotionValue<number> }) {
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity }}
      className="absolute inset-y-0 left-0 flex items-center rounded-[var(--radius-card)] bg-success px-5 text-white"
    >
      <Plus className="h-5 w-5" />
    </motion.div>
  );
}

function RightDecrementReveal({ opacity }: { opacity: MotionValue<number> }) {
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity }}
      className="absolute inset-y-0 left-0 flex items-center rounded-[var(--radius-card)] bg-accent px-5 text-white"
    >
      <Minus className="h-5 w-5" />
    </motion.div>
  );
}

function LeftDeleteReveal({ opacity }: { opacity: MotionValue<number> }) {
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity }}
      className="absolute inset-y-0 right-0 flex items-center rounded-[var(--radius-card)] bg-error px-5 text-white"
    >
      <Trash2 className="h-5 w-5" />
    </motion.div>
  );
}

type DeleteConfirmProps = {
  confirmError: string | null;
  confirmRef: React.RefObject<HTMLButtonElement | null>;
  deleting: boolean;
  itemName: string;
  onCancel: () => void;
  onConfirm: () => void;
};

function DeleteConfirmOverlay({
  confirmError,
  confirmRef,
  deleting,
  itemName,
  onCancel,
  onConfirm,
}: DeleteConfirmProps) {
  return (
    <div
      role="alertdialog"
      aria-label={`Confirm delete ${itemName}`}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] bg-error/90 px-4"
    >
      <p className="text-sm font-semibold text-white">Delete {itemName}?</p>
      <div className="flex gap-3">
        <button
          type="button"
          ref={confirmRef}
          disabled={deleting}
          className="rounded-[var(--radius-pill)] border border-white/40 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/10"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={deleting}
          className="rounded-[var(--radius-pill)] bg-white px-4 py-1.5 text-sm font-medium text-error hover:bg-white/90"
          onClick={onConfirm}
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>
      {confirmError ? (
        <p aria-live="polite" className="text-center text-sm font-medium text-white">
          {confirmError}
        </p>
      ) : null}
    </div>
  );
}

type QuantityCallbacks = {
  itemName: string;
  onDecrement: () => Promise<void>;
  onIncrement: () => Promise<void>;
  setAnnouncement: (msg: string) => void;
};

async function executeQuantityAction(action: "increment" | "decrement", cb: QuantityCallbacks) {
  if (action === "increment") {
    await cb.onIncrement();
    cb.setAnnouncement(`${cb.itemName} quantity increased`);
  } else {
    await cb.onDecrement();
    cb.setAnnouncement(`${cb.itemName} quantity decreased`);
  }
}

type KeyboardCallbacks = {
  onCancelDelete: () => void;
  onDecrement: () => Promise<void>;
  onEdit: () => void;
  onIncrement: () => Promise<void>;
  openDeleteConfirm: () => void;
  pendingDelete: boolean;
};

function handleItemKeyDown(event: React.KeyboardEvent, cb: KeyboardCallbacks) {
  if (cb.pendingDelete) {
    if (event.key === "Escape") {
      event.preventDefault();
      cb.onCancelDelete();
    }

    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    void cb.onIncrement().catch(() => {});
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    void cb.onDecrement().catch(() => {});
  } else if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    cb.openDeleteConfirm();
  } else if (event.key === "Enter") {
    event.preventDefault();
    cb.onEdit();
  }
}

function useSwipeGesture(
  item: InventoryItem,
  onDecrement: () => Promise<void>,
  onIncrement: () => Promise<void>,
  requestDelete: () => void,
) {
  const x = useMotionValue(0);
  const prevActionRef = useRef<SwipeAction>(null);
  const [announcement, setAnnouncement] = useState("");

  const incrementOpacity = useTransform(
    x,
    [REVEAL_FADE_PX, SWIPE_INCREMENT_THRESHOLD_PX, SWIPE_DECREMENT_THRESHOLD_PX],
    [0, 1, 0],
  );
  const decrementOpacity = useTransform(
    x,
    [SWIPE_INCREMENT_THRESHOLD_PX + 20, SWIPE_DECREMENT_THRESHOLD_PX],
    [0, 1],
  );
  const deleteOpacity = useTransform(
    x,
    [SWIPE_DELETE_THRESHOLD_PX, -REVEAL_FADE_PX],
    [1, 0],
  );

  useMotionValueEvent(x, "change", (latest) => {
    const action = decideDragAction(latest);
    if (action === prevActionRef.current) return;
    prevActionRef.current = action;
    if (action !== null) safeVibrate(HAPTIC_MS);
  });

  async function handleDragEnd(_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    const action = decideDragAction(info.offset.x);
    prevActionRef.current = null;
    void animate(x, 0, { damping: SNAP_DAMPING, stiffness: SNAP_STIFFNESS, type: "spring" });
    if (action === null) return;
    if (action === "delete") {
      requestDelete();
      return;
    }
    try {
      await executeQuantityAction(action, { itemName: item.name, onDecrement, onIncrement, setAnnouncement });
    } catch {
      // Store enforces quantity bounds; absorb at-limit errors
    }
  }

  return { announcement, decrementOpacity, deleteOpacity, handleDragEnd, incrementOpacity, x };
}

function buildDeleteErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to delete this item.";
}

function useDeleteConfirmation(onDelete: () => Promise<void>) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const [pendingDelete, setPendingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (pendingDelete) {
      cancelButtonRef.current?.focus();
    }
  }, [pendingDelete]);

  function openDeleteConfirm() {
    setDeleteError(null);
    setPendingDelete(true);
  }

  function cancelDelete() {
    setDeleteError(null);
    setPendingDelete(false);
    itemRef.current?.focus();
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);

    try {
      await onDelete();
      setPendingDelete(false);
    } catch (error) {
      setDeleteError(buildDeleteErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return {
    cancelButtonRef,
    cancelDelete,
    confirmDelete,
    deleteError,
    deleting,
    itemRef,
    openDeleteConfirm,
    pendingDelete,
  };
}

export function SwipeableItem({
  item,
  onDecrement,
  onDelete,
  onEdit,
  onIncrement,
}: SwipeableItemProps) {
  const { cancelButtonRef, cancelDelete, confirmDelete, deleteError, deleting, itemRef, openDeleteConfirm, pendingDelete } =
    useDeleteConfirmation(onDelete);
  const { announcement, decrementOpacity, deleteOpacity, handleDragEnd, incrementOpacity, x } =
    useSwipeGesture(item, onDecrement, onIncrement, openDeleteConfirm);

  return (
    <div
      ref={itemRef}
      role="listitem"
      tabIndex={0}
      aria-label={`${item.name}, quantity ${item.quantity}`}
      className="relative overflow-hidden rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      onKeyDown={(e) =>
        handleItemKeyDown(e, {
          onCancelDelete: cancelDelete,
          onDecrement,
          onEdit,
          onIncrement,
          openDeleteConfirm,
          pendingDelete,
        })
      }
    >
      <RightIncrementReveal opacity={incrementOpacity} />
      <RightDecrementReveal opacity={decrementOpacity} />
      <LeftDeleteReveal opacity={deleteOpacity} />
      <motion.div
        drag="x"
        dragConstraints={{ left: -DRAG_BOUND_PX, right: DRAG_BOUND_PX }}
        dragElastic={0}
        dragMomentum={false}
        style={{ position: "relative", x, zIndex: 10 }}
        onDragEnd={(event, info) => void handleDragEnd(event, info)}
        onTap={onEdit}
      >
        <ItemCard item={item} />
      </motion.div>
      {pendingDelete ? (
        <DeleteConfirmOverlay
          confirmError={deleteError}
          confirmRef={cancelButtonRef}
          deleting={deleting}
          itemName={item.name}
          onCancel={cancelDelete}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
      <span aria-atomic="true" aria-live="polite" className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
