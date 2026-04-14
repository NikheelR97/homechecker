"use client";

import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Package2 } from "lucide-react";

import { selectInventoryItems, useInventoryStore } from "@/stores/inventoryStore";
import { useUiStore } from "@/stores/uiStore";
import type { InventoryItem } from "@/types";
import { FilterBar } from "@/components/inventory/FilterBar";
import { ItemDetailSheet } from "@/components/inventory/ItemDetailSheet";
import { SwipeableItem } from "@/components/inventory/SwipeableItem";

function SkeletonCard() {
  return (
    <div className="rounded-[var(--radius-card)] border border-border-subtle bg-bg-surface p-3">
      <div className="aspect-square rounded-[var(--radius-input)] bg-bg-recessed" />
      <div className="mt-2 space-y-2">
        <div className="h-4 w-full rounded-full bg-bg-recessed" />
        <div className="h-3 w-2/3 rounded-full bg-bg-recessed" />
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading inventory" className="grid grid-cols-2 gap-3">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-bg-recessed">
        <Package2 aria-hidden="true" className="h-8 w-8 text-text-secondary" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-text-primary">
        {hasFilters ? "No matching items" : "No items yet"}
      </h2>
      <p className="mt-2 max-w-xs text-sm text-text-secondary">
        {hasFilters
          ? "Try adjusting your search or filters."
          : "Scan a barcode or use manual entry to add your first household item."}
      </p>
    </div>
  );
}

function GridItem({ item }: { item: InventoryItem }) {
  const incrementQuantity = useInventoryStore((s) => s.incrementQuantity);
  const decrementQuantity = useInventoryStore((s) => s.decrementQuantity);
  const deleteItem = useInventoryStore((s) => s.deleteItem);
  const openSheet = useUiStore((s) => s.openSheet);

  return (
    <motion.div
      layout
      animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.2 } }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ layout: { type: "spring" } }}
    >
      <SwipeableItem
        item={item}
        onDecrement={async () => { await decrementQuantity(item.id); }}
        onDelete={async () => { await deleteItem(item.id); }}
        onEdit={() => openSheet("item-detail", item.id)}
        onIncrement={async () => { await incrementQuantity(item.id); }}
      />
    </motion.div>
  );
}

function ItemGrid({ items }: { items: InventoryItem[] }) {
  return (
    <div role="list" aria-label="Inventory items" className="grid grid-cols-2 gap-3">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <GridItem key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </div>
  );
}

export function InventoryGrid() {
  const hasHydrated = useInventoryStore((s) => s.hasHydrated);
  const hydrate = useInventoryStore((s) => s.hydrate);
  const items = useInventoryStore((s) => s.items);
  const filterCategory = useUiStore((s) => s.filterCategory);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const sortBy = useUiStore((s) => s.sortBy);

  useEffect(() => {
    if (!hasHydrated) {
      void hydrate();
    }
  }, [hasHydrated, hydrate]);

  const filteredItems = useMemo(
    () => selectInventoryItems(items, { filterCategory, searchQuery, sortBy }),
    [items, filterCategory, searchQuery, sortBy],
  );
  const hasFilters = searchQuery.length > 0 || filterCategory !== "all";

  return (
    <div className="space-y-4">
      <FilterBar />
      {!hasHydrated ? (
        <LoadingSkeleton />
      ) : filteredItems.length === 0 ? (
        <EmptyState hasFilters={hasFilters} />
      ) : (
        <ItemGrid items={filteredItems} />
      )}
      <ItemDetailSheet />
    </div>
  );
}
