import { create, type StoreApi } from "zustand";

import { invariant } from "@/lib/assert";
import { MAX_ITEMS, MAX_QUANTITY } from "@/lib/constants";
import {
  dbAddItem,
  dbDeleteItem,
  dbGetAllItems,
  dbGetItem,
  dbPutItem,
} from "@/lib/db";
import {
  CreateItemInputSchema,
  InventoryItemArraySchema,
  InventoryItemSchema,
  UpdateItemInputSchema,
} from "@/schemas/item.schema";
import type {
  CreateItemInput,
  InventoryFilters,
  InventoryItem,
  UpdateItemInput,
} from "@/types";

type InventoryStoreState = {
  hasHydrated: boolean;
  items: InventoryItem[];
  pendingEnrichmentIds: string[];
  hydrate: () => Promise<void>;
  addItem: (input: CreateItemInput) => Promise<InventoryItem>;
  updateItem: (id: string, input: UpdateItemInput) => Promise<InventoryItem>;
  deleteItem: (id: string) => Promise<void>;
  incrementQuantity: (id: string) => Promise<InventoryItem>;
  decrementQuantity: (id: string) => Promise<InventoryItem>;
  queueEnrichment: (id: string) => Promise<InventoryItem>;
};

type InventoryStoreSet = StoreApi<InventoryStoreState>["setState"];
type InventoryStoreGet = StoreApi<InventoryStoreState>["getState"];

function buildPendingEnrichmentIds(items: InventoryItem[]) {
  return items
    .filter((item) => item.barcodeLookupStatus === "pending")
    .map((item) => item.id);
}

function sortInventoryItems(items: InventoryItem[]) {
  return [...items].sort((leftItem, rightItem) =>
    rightItem.updatedAt.localeCompare(leftItem.updatedAt),
  );
}

function upsertInventoryItem(items: InventoryItem[], nextItem: InventoryItem) {
  const remainingItems = items.filter((item) => item.id !== nextItem.id);

  return sortInventoryItems([...remainingItems, nextItem]);
}

function setInventoryItems(
  set: InventoryStoreSet,
  items: InventoryItem[],
  hasHydrated?: boolean,
) {
  set({
    hasHydrated: hasHydrated ?? true,
    items,
    pendingEnrichmentIds: buildPendingEnrichmentIds(items),
  });
}

function createInventoryItem(input: CreateItemInput) {
  const validatedInput = CreateItemInputSchema.parse(input);
  const timestamp = new Date().toISOString();

  return InventoryItemSchema.parse({
    ...validatedInput,
    createdAt: timestamp,
    id: crypto.randomUUID(),
    updatedAt: timestamp,
  });
}

function mergeInventoryItem(currentItem: InventoryItem, input: UpdateItemInput) {
  const validatedInput = UpdateItemInputSchema.parse(input);

  return InventoryItemSchema.parse({
    ...currentItem,
    ...validatedInput,
    updatedAt: new Date().toISOString(),
  });
}

function ensureItemCapacity(items: InventoryItem[]) {
  invariant(items.length < MAX_ITEMS, "Inventory is at capacity");
}

async function getRequiredItem(id: string) {
  const item = await dbGetItem(id);

  invariant(item, "Inventory item was not found");

  return item;
}

async function hydrateInventory(set: InventoryStoreSet) {
  const items = sortInventoryItems(await dbGetAllItems());

  setInventoryItems(set, items, true);
}

async function addInventoryItem(
  set: InventoryStoreSet,
  get: InventoryStoreGet,
  input: CreateItemInput,
) {
  ensureItemCapacity(get().items);

  const nextItem = createInventoryItem(input);

  await dbAddItem(nextItem);
  await hydrateInventory(set);

  return nextItem;
}

async function updateInventoryItem(
  set: InventoryStoreSet,
  id: string,
  input: UpdateItemInput,
) {
  const currentItem = await getRequiredItem(id);
  const nextItem = mergeInventoryItem(currentItem, input);

  await dbPutItem(nextItem);

  set((state) => ({
    items: upsertInventoryItem(state.items, nextItem),
    pendingEnrichmentIds: buildPendingEnrichmentIds(
      upsertInventoryItem(state.items, nextItem),
    ),
  }));

  return nextItem;
}

async function deleteInventoryEntry(set: InventoryStoreSet, id: string) {
  await getRequiredItem(id);
  await dbDeleteItem(id);

  set((state) => {
    const items = state.items.filter((item) => item.id !== id);

    return {
      items,
      pendingEnrichmentIds: buildPendingEnrichmentIds(items),
    };
  });
}

async function changeItemQuantity(
  get: InventoryStoreGet,
  id: string,
  delta: 1 | -1,
) {
  const item = await getRequiredItem(id);

  invariant(item.quantity + delta >= 1, "Quantity cannot go below one");
  invariant(
    item.quantity + delta <= MAX_QUANTITY,
    "Quantity is already at the maximum",
  );

  return get().updateItem(id, {
    quantity: item.quantity + delta,
  });
}

export function selectInventoryItems(
  items: InventoryItem[],
  filters: InventoryFilters,
) {
  const validatedItems = InventoryItemArraySchema.parse(items);
  const normalizedQuery = filters.searchQuery.trim().toLocaleLowerCase();
  const filteredItems = validatedItems.filter((item) => {
    if (filters.filterCategory !== "all" && item.appCategory !== filters.filterCategory) {
      return false;
    }

    if (normalizedQuery.length === 0) {
      return true;
    }

    return [item.name, item.brand ?? "", item.room, item.notes]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery);
  });

  if (filters.sortBy === "name-asc") {
    return [...filteredItems].sort((leftItem, rightItem) =>
      leftItem.name.localeCompare(rightItem.name),
    );
  }

  if (filters.sortBy === "quantity-desc") {
    return [...filteredItems].sort(
      (leftItem, rightItem) => rightItem.quantity - leftItem.quantity,
    );
  }

  return [...filteredItems].sort((leftItem, rightItem) =>
    rightItem.updatedAt.localeCompare(leftItem.updatedAt),
  );
}

export const useInventoryStore = create<InventoryStoreState>((set, get) => ({
  hasHydrated: false,
  items: [],
  pendingEnrichmentIds: [],
  hydrate: () => hydrateInventory(set),
  addItem: (input) => addInventoryItem(set, get, input),
  updateItem: (id, input) => updateInventoryItem(set, id, input),
  deleteItem: (id) => deleteInventoryEntry(set, id),
  incrementQuantity: (id) => changeItemQuantity(get, id, 1),
  decrementQuantity: (id) => changeItemQuantity(get, id, -1),
  queueEnrichment: (id) =>
    get().updateItem(id, {
      barcodeLookupStatus: "pending",
    }),
}));
