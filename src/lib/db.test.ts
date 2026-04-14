import {
  dbClearAllForTests,
  dbDeleteBarcodeCache,
  dbDeleteItem,
  dbGetAllItems,
  dbGetBarcodeCache,
  dbGetItem,
  dbPutBarcodeCache,
  dbPutItem,
  dbResetForTests,
} from "@/lib/db";

const timestamp = new Date().toISOString();

const baseItem = {
  id: crypto.randomUUID(),
  barcode: "12345678",
  name: "Shelf bin",
  brand: "Neat",
  appCategory: "storage" as const,
  sourceCategoryRaw: "Storage",
  room: "office" as const,
  quantity: 3,
  notes: "Top shelf",
  imageUrl: "https://images.barcodelookup.com/1234/example.jpg",
  source: "manual" as const,
  barcodeLookupStatus: "manual" as const,
  createdAt: timestamp,
  updatedAt: timestamp,
};

describe("db", () => {
  beforeEach(async () => {
    await dbResetForTests();
  });

  afterEach(async () => {
    await dbClearAllForTests();
  });

  it("persists and retrieves inventory items", async () => {
    await dbPutItem(baseItem);

    await expect(dbGetItem(baseItem.id)).resolves.toMatchObject({
      id: baseItem.id,
      name: "Shelf bin",
    });
    await expect(dbGetAllItems()).resolves.toHaveLength(1);
  });

  it("deletes items cleanly", async () => {
    await dbPutItem(baseItem);
    await dbDeleteItem(baseItem.id);

    await expect(dbGetItem(baseItem.id)).resolves.toBeUndefined();
  });

  it("persists and deletes cached barcode metadata", async () => {
    await dbPutBarcodeCache({
      barcode: "12345678",
      title: "Shelf bin",
      brand: null,
      categoryRaw: "Storage",
      imageUrl: null,
      manufacturer: null,
      source: "barcodelookup",
    });

    await expect(dbGetBarcodeCache("12345678")).resolves.toMatchObject({
      barcode: "12345678",
    });

    await dbDeleteBarcodeCache("12345678");

    await expect(dbGetBarcodeCache("12345678")).resolves.toBeUndefined();
  });
});
