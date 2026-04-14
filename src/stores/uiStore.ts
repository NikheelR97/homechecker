import { create } from "zustand";

import { invariant } from "@/lib/assert";
import { MAX_ITEM_NAME_LENGTH } from "@/lib/constants";
import {
  APP_CATEGORY_VALUES,
  INVENTORY_SORT_VALUES,
  type AppCategory,
  type InventorySort,
} from "@/types";

type ActiveSheet = "scan-result" | "item-detail" | null;
type FilterCategory = AppCategory | "all";

type UiStoreState = {
  activeSheet: ActiveSheet;
  filterCategory: FilterCategory;
  scannerActive: boolean;
  searchQuery: string;
  selectedItemId: string | null;
  sortBy: InventorySort;
  openSheet: (sheet: Exclude<ActiveSheet, null>, selectedItemId?: string | null) => void;
  closeSheet: () => void;
  setFilterCategory: (category: FilterCategory) => void;
  setScannerActive: (active: boolean) => void;
  setSearchQuery: (value: string) => void;
  setSortBy: (sortBy: InventorySort) => void;
};

function isFilterCategory(value: FilterCategory) {
  return value === "all" || APP_CATEGORY_VALUES.includes(value);
}

function isInventorySort(value: InventorySort) {
  return INVENTORY_SORT_VALUES.includes(value);
}

export const useUiStore = create<UiStoreState>((set) => ({
  activeSheet: null,
  filterCategory: "all",
  scannerActive: true,
  searchQuery: "",
  selectedItemId: null,
  sortBy: "updated-desc",
  openSheet(sheet, selectedItemId = null) {
    set({
      activeSheet: sheet,
      selectedItemId,
    });
  },
  closeSheet() {
    set({
      activeSheet: null,
      selectedItemId: null,
    });
  },
  setFilterCategory(category) {
    invariant(isFilterCategory(category), "Filter category is invalid");

    set({
      filterCategory: category,
    });
  },
  setScannerActive(active) {
    set({
      scannerActive: active,
    });
  },
  setSearchQuery(value) {
    const trimmedValue = value.trimStart();

    invariant(
      trimmedValue.length <= MAX_ITEM_NAME_LENGTH,
      "Search query exceeds the allowed length",
    );

    set({
      searchQuery: trimmedValue,
    });
  },
  setSortBy(sortBy) {
    invariant(isInventorySort(sortBy), "Inventory sort option is invalid");

    set({
      sortBy,
    });
  },
}));
