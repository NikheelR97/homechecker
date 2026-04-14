"use client";

import { SlidersHorizontal } from "lucide-react";

import { cn, formatLabel } from "@/lib/utils";
import {
  APP_CATEGORY_VALUES,
  INVENTORY_SORT_VALUES,
  type InventorySort,
} from "@/types";
import { useUiStore } from "@/stores/uiStore";
import { Input } from "@/components/ui/Input";

type CategoryChipProps = {
  active: boolean;
  label: string;
  onClick: () => void;
};

function CategoryChip({ active, label, onClick }: CategoryChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "rounded-[var(--radius-pill)] border px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-accent bg-accent text-white"
          : "border-border-subtle bg-bg-recessed text-text-secondary hover:bg-bg-surface hover:text-text-primary",
      )}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function formatSortLabel(value: InventorySort) {
  if (value === "updated-desc") return "Recently updated";
  if (value === "name-asc") return "Name A\u2192Z";
  return "Most items first";
}

function SortSelect({
  onChange,
  sortBy,
}: {
  onChange: (value: InventorySort) => void;
  sortBy: InventorySort;
}) {
  return (
    <label className="flex shrink-0 items-center gap-2">
      <SlidersHorizontal className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden="true" />
      <select
        aria-label="Sort items"
        className="rounded-[var(--radius-input)] border border-border-subtle bg-bg-recessed px-2 py-1.5 text-sm text-text-primary outline-none focus:border-accent"
        value={sortBy}
        onChange={(event) => onChange(event.target.value as InventorySort)}
      >
        {INVENTORY_SORT_VALUES.map((value) => (
          <option key={value} value={value}>
            {formatSortLabel(value)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterBar() {
  const filterCategory = useUiStore((s) => s.filterCategory);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const sortBy = useUiStore((s) => s.sortBy);
  const setFilterCategory = useUiStore((s) => s.setFilterCategory);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const setSortBy = useUiStore((s) => s.setSortBy);

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <Input
            aria-label="Search inventory"
            placeholder="Search items\u2026"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <SortSelect sortBy={sortBy} onChange={setSortBy} />
      </div>
      <div
        role="group"
        aria-label="Filter by category"
        className="flex flex-wrap gap-2"
      >
        <CategoryChip
          active={filterCategory === "all"}
          label="All"
          onClick={() => setFilterCategory("all")}
        />
        {APP_CATEGORY_VALUES.map((value) => (
          <CategoryChip
            key={value}
            active={filterCategory === value}
            label={formatLabel(value)}
            onClick={() => setFilterCategory(value)}
          />
        ))}
      </div>
    </div>
  );
}
