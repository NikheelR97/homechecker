import "fake-indexeddb/auto";
import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { InventoryGrid } from "@/components/inventory/InventoryGrid";
import { useInventoryStore } from "@/stores/inventoryStore";
import { useUiStore } from "@/stores/uiStore";
import type { InventoryItem } from "@/types";

vi.mock("@/components/inventory/SwipeableItem", () => ({
  SwipeableItem: ({ item }: { item: InventoryItem }) => (
    <div role="listitem">{item.name}</div>
  ),
}));

function makeItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: crypto.randomUUID(),
    barcode: null,
    name: "Test Item",
    brand: null,
    appCategory: "other",
    sourceCategoryRaw: null,
    room: "other",
    quantity: 1,
    notes: "",
    imageUrl: null,
    source: "manual",
    barcodeLookupStatus: "manual",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function resetStores() {
  useInventoryStore.setState({ hasHydrated: true, items: [], pendingEnrichmentIds: [] });
  useUiStore.setState({
    activeSheet: null,
    filterCategory: "all",
    scannerActive: false,
    searchQuery: "",
    selectedItemId: null,
    sortBy: "updated-desc",
  });
}

beforeEach(resetStores);

it("shows the empty state when there are no items", () => {
  render(<InventoryGrid />);
  expect(screen.getByText("No items yet")).toBeInTheDocument();
});

it("renders each item name in the grid", () => {
  const items = [makeItem({ name: "Lamp" }), makeItem({ name: "Chair" })];
  useInventoryStore.setState({ hasHydrated: true, items, pendingEnrichmentIds: [] });
  render(<InventoryGrid />);
  expect(screen.getByText("Lamp")).toBeInTheDocument();
  expect(screen.getByText("Chair")).toBeInTheDocument();
});

it("shows the loading skeleton before hydration and hides the item list", () => {
  useInventoryStore.setState({ hasHydrated: false, items: [], pendingEnrichmentIds: [] });
  render(<InventoryGrid />);
  expect(screen.queryByText("No items yet")).toBeNull();
  expect(screen.queryByRole("list", { name: /inventory items/i })).toBeNull();
});

it("shows the filter-empty state when active filters produce no results", () => {
  const items = [makeItem({ name: "Lamp", appCategory: "electronics" })];
  useInventoryStore.setState({ hasHydrated: true, items, pendingEnrichmentIds: [] });
  useUiStore.setState({
    activeSheet: null,
    filterCategory: "furniture",
    scannerActive: false,
    searchQuery: "",
    selectedItemId: null,
    sortBy: "updated-desc",
  });
  render(<InventoryGrid />);
  expect(screen.getByText("No matching items")).toBeInTheDocument();
});

it("renders FilterBar with a search input", () => {
  render(<InventoryGrid />);
  expect(screen.getByRole("textbox", { name: /search inventory/i })).toBeInTheDocument();
});

it("shows the inventory list container when items are present", () => {
  const items = [makeItem({ name: "Lamp" })];
  useInventoryStore.setState({ hasHydrated: true, items, pendingEnrichmentIds: [] });
  render(<InventoryGrid />);
  expect(screen.getByRole("list", { name: /inventory items/i })).toBeInTheDocument();
});
