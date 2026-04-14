import { MAX_ITEMS, MAX_QUANTITY } from "@/lib/constants";
import { dbClearAllForTests, dbPutItem, dbResetForTests } from "@/lib/db";
import { selectInventoryItems, useInventoryStore } from "@/stores/inventoryStore";

const validCreateInput = {
  barcode: "12345678",
  name: "Desk Lamp",
  brand: "Lumina",
  appCategory: "decor" as const,
  sourceCategoryRaw: "Home > Lighting",
  room: "office" as const,
  quantity: 1,
  notes: "Near the monitor",
  imageUrl: "https://images.barcodelookup.com/1234/example.jpg",
  source: "scan" as const,
  barcodeLookupStatus: "pending" as const,
};

const visibleItemsFixture = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    barcode: null,
    name: "Desk Lamp",
    brand: "Lumina",
    appCategory: "decor" as const,
    sourceCategoryRaw: null,
    room: "office" as const,
    quantity: 2,
    notes: "Work area",
    imageUrl: null,
    source: "manual" as const,
    barcodeLookupStatus: "manual" as const,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-03T00:00:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    barcode: null,
    name: "Bath Towels",
    brand: null,
    appCategory: "bathroom" as const,
    sourceCategoryRaw: null,
    room: "bathroom" as const,
    quantity: 5,
    notes: "Guest set",
    imageUrl: null,
    source: "manual" as const,
    barcodeLookupStatus: "manual" as const,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

function createMaxedInventoryItems() {
  return Array.from({ length: MAX_ITEMS }, (_, index) => ({
    id: `item-${index}`,
    barcode: null,
    name: `Item ${index}`,
    brand: null,
    appCategory: "other" as const,
    sourceCategoryRaw: null,
    room: "other" as const,
    quantity: 1,
    notes: "",
    imageUrl: null,
    source: "manual" as const,
    barcodeLookupStatus: "manual" as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

async function resetInventoryStoreTestState() {
  useInventoryStore.setState({
    hasHydrated: false,
    items: [],
    pendingEnrichmentIds: [],
  });
  await dbResetForTests();
}

async function clearInventoryStoreTestState() {
  await dbClearAllForTests();
}

function createStoredItem(id: string, name: string) {
  const timestamp = new Date().toISOString();

  return {
    id,
    barcode: null,
    name,
    brand: null,
    appCategory: "other" as const,
    sourceCategoryRaw: null,
    room: "other" as const,
    quantity: 1,
    notes: "",
    imageUrl: null,
    source: "manual" as const,
    barcodeLookupStatus: "manual" as const,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

describe("inventory store persistence", () => {
  beforeEach(async () => {
    await resetInventoryStoreTestState();
  });

  afterEach(async () => {
    await clearInventoryStoreTestState();
  });

  it("adds items, hydrates from IndexedDB, and rebuilds the pending queue", async () => {
    const createdItem = await useInventoryStore.getState().addItem(validCreateInput);

    expect(createdItem.id).toBeTruthy();
    expect(useInventoryStore.getState().pendingEnrichmentIds).toEqual([createdItem.id]);

    useInventoryStore.setState({
      hasHydrated: false,
      items: [],
      pendingEnrichmentIds: [],
    });

    await useInventoryStore.getState().hydrate();

    expect(useInventoryStore.getState().items).toHaveLength(1);
    expect(useInventoryStore.getState().pendingEnrichmentIds).toEqual([createdItem.id]);
  });

  it("keeps previously persisted items visible when addItem runs before hydrate", async () => {
    const existingItem = createStoredItem(
      "33333333-3333-4333-8333-333333333333",
      "Stored Bin",
    );

    await dbPutItem(existingItem);

    const createdItem = await useInventoryStore.getState().addItem(validCreateInput);

    expect(useInventoryStore.getState().items).toHaveLength(2);
    expect(useInventoryStore.getState().items.map((item) => item.id)).toEqual(
      expect.arrayContaining([existingItem.id, createdItem.id]),
    );
  });
});

describe("inventory store mutations", () => {
  beforeEach(async () => {
    await resetInventoryStoreTestState();
  });

  afterEach(async () => {
    await clearInventoryStoreTestState();
  });

  it("increments, decrements, and queues enrichment with bounded quantities", async () => {
    const createdItem = await useInventoryStore.getState().addItem(validCreateInput);

    await useInventoryStore.getState().incrementQuantity(createdItem.id);
    expect(useInventoryStore.getState().items[0]?.quantity).toBe(2);

    await useInventoryStore.getState().decrementQuantity(createdItem.id);
    expect(useInventoryStore.getState().items[0]?.quantity).toBe(1);

    await useInventoryStore.getState().queueEnrichment(createdItem.id);
    expect(useInventoryStore.getState().items[0]?.barcodeLookupStatus).toBe("pending");

    await expect(
      useInventoryStore.getState().updateItem(createdItem.id, {
        quantity: MAX_QUANTITY + 1,
      }),
    ).rejects.toThrow();
  });
});

describe("inventory store mutation boundaries", () => {
  beforeEach(async () => {
    await resetInventoryStoreTestState();
  });

  afterEach(async () => {
    await clearInventoryStoreTestState();
  });

  it("prevents the collection from exceeding the configured limit", async () => {
    useInventoryStore.setState({
      hasHydrated: true,
      items: createMaxedInventoryItems(),
      pendingEnrichmentIds: [],
    });

    await expect(
      useInventoryStore.getState().addItem({
        ...validCreateInput,
        barcode: null,
        source: "manual",
        barcodeLookupStatus: "manual",
      }),
    ).rejects.toThrow("Inventory is at capacity");
  });

  it("rejects quantity changes beyond the lower and upper bounds", async () => {
    const createdItem = await useInventoryStore.getState().addItem({
      ...validCreateInput,
      barcodeLookupStatus: "manual",
      quantity: MAX_QUANTITY,
      source: "manual",
    });

    await expect(
      useInventoryStore.getState().incrementQuantity(createdItem.id),
    ).rejects.toThrow("Quantity is already at the maximum");

    await useInventoryStore.getState().updateItem(createdItem.id, { quantity: 1 });

    await expect(
      useInventoryStore.getState().decrementQuantity(createdItem.id),
    ).rejects.toThrow("Quantity cannot go below one");
  });

  it("retains both items when addItem runs concurrently", async () => {
    const [firstItem, secondItem] = await Promise.all([
      useInventoryStore.getState().addItem({
        ...validCreateInput,
        name: "Desk Lamp",
      }),
      useInventoryStore.getState().addItem({
        ...validCreateInput,
        name: "Floor Lamp",
      }),
    ]);

    expect(useInventoryStore.getState().items).toHaveLength(2);
    expect(useInventoryStore.getState().items.map((item) => item.id)).toEqual(
      expect.arrayContaining([firstItem.id, secondItem.id]),
    );
  });
});

describe("inventory selectors", () => {
  it("filters and sorts visible inventory items", () => {
    expect(
      selectInventoryItems(visibleItemsFixture, {
        filterCategory: "all",
        searchQuery: "lamp",
        sortBy: "name-asc",
      }),
    ).toHaveLength(1);
    expect(
      selectInventoryItems(visibleItemsFixture, {
        filterCategory: "all",
        searchQuery: "",
        sortBy: "quantity-desc",
      })[0]?.quantity,
    ).toBe(5);
    expect(
      selectInventoryItems(visibleItemsFixture, {
        filterCategory: "bathroom",
        searchQuery: "",
        sortBy: "updated-desc",
      })[0]?.id,
    ).toBe("22222222-2222-4222-8222-222222222222");
  });
});
