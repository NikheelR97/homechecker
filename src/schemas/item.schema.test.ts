import { MAX_ITEM_NAME_LENGTH, MAX_QUANTITY } from "@/lib/constants";
import {
  CreateItemInputSchema,
  InventoryItemSchema,
  UpdateItemInputSchema,
} from "@/schemas/item.schema";

describe("item schemas", () => {
  it("accepts a valid inventory item", () => {
    const timestamp = new Date().toISOString();

    expect(
      InventoryItemSchema.parse({
        id: crypto.randomUUID(),
        barcode: "12345678",
        name: "Desk lamp",
        brand: "Lumina",
        appCategory: "decor",
        sourceCategoryRaw: "Home > Lighting",
        room: "office",
        quantity: 2,
        notes: "Left shelf",
        imageUrl: "https://images.barcodelookup.com/1234/example.jpg",
        source: "scan",
        barcodeLookupStatus: "resolved",
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    ).toMatchObject({
      name: "Desk lamp",
      quantity: 2,
    });
  });

  it("rejects item names beyond the configured boundary", () => {
    expect(() =>
      CreateItemInputSchema.parse({
        barcode: null,
        name: "a".repeat(MAX_ITEM_NAME_LENGTH + 1),
        brand: null,
        appCategory: "other",
        sourceCategoryRaw: null,
        room: "other",
        quantity: 1,
        notes: "",
        imageUrl: null,
        source: "manual",
        barcodeLookupStatus: "manual",
      }),
    ).toThrow();
  });

  it("rejects quantities above the configured maximum", () => {
    expect(() =>
      UpdateItemInputSchema.parse({
        quantity: MAX_QUANTITY + 1,
      }),
    ).toThrow();
  });
});
