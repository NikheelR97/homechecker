"use client";

import { useRef, useState } from "react";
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

type ActionCallbacks = {
  itemName: string;
  onDecrement: () => Promise<void>;
  onDelete: () => Promise<void>;
  onIncrement: () => Promise<void>;
  setAnnouncement: (msg: string) => void;
};

async function executeSwipeAction(action: SwipeAction, cb: ActionCallbacks) {
  if (action === "increment") {
    await cb.onIncrement();
    cb.setAnnouncement(`${cb.itemName} quantity increased`);
  } else if (action === "decrement") {
    await cb.onDecrement();
    cb.setAnnouncement(`${cb.itemName} quantity decreased`);
  } else if (action === "delete") {
    await cb.onDelete();
    cb.setAnnouncement(`${cb.itemName} removed from inventory`);
  }
}

function useSwipeGesture(
  item: InventoryItem,
  onDecrement: () => Promise<void>,
  onDelete: () => Promise<void>,
  onIncrement: () => Promise<void>,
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
    try {
      await executeSwipeAction(action, { itemName: item.name, onDecrement, onDelete, onIncrement, setAnnouncement });
    } catch {
      // Store enforces quantity bounds; absorb at-limit errors
    }
  }

  return { announcement, decrementOpacity, deleteOpacity, handleDragEnd, incrementOpacity, x };
}

export function SwipeableItem({
  item,
  onDecrement,
  onDelete,
  onEdit,
  onIncrement,
}: SwipeableItemProps) {
  const {
    announcement,
    decrementOpacity,
    deleteOpacity,
    handleDragEnd,
    incrementOpacity,
    x,
  } = useSwipeGesture(item, onDecrement, onDelete, onIncrement);

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowRight") {
      void onIncrement().catch(() => {});
    } else if (event.key === "ArrowLeft") {
      void onDecrement().catch(() => {});
    } else if (event.key === "Delete" || event.key === "Backspace") {
      void onDelete().catch(() => {});
    }
  }

  return (
    <div
      role="listitem"
      tabIndex={0}
      aria-label={`${item.name}, quantity ${item.quantity}`}
      className="relative overflow-hidden rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      onKeyDown={handleKeyDown}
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
      <span aria-atomic="true" aria-live="polite" className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
