import { vi } from "vitest";

import { buildPendingEnrichmentPatch, syncPendingEnrichmentQueue } from "@/lib/pendingEnrichment";
import type { InventoryItem, ProductMetadata } from "@/types";

const basePendingItem: InventoryItem = {
  id: "1f4a4f4a-7fd3-4ce3-bfbc-27229d9b5c11",
  barcode: "737628064502",
  name: "Desk Lamp",
  brand: null,
  appCategory: "other",
  sourceCategoryRaw: null,
  room: "office",
  quantity: 1,
  notes: "User note",
  imageUrl: null,
  source: "scan",
  barcodeLookupStatus: "pending",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

const resolvedProduct: ProductMetadata = {
  barcode: "737628064502",
  title: "Desk Lamp Deluxe",
  brand: "Lumina",
  categoryRaw: "Office Lighting",
  imageUrl: "https://images.barcodelookup.com/example.png",
  manufacturer: "Lumina",
  source: "barcodelookup",
};

it("fills only missing metadata fields when enrichment succeeds", () => {
  expect(buildPendingEnrichmentPatch(basePendingItem, resolvedProduct)).toEqual({
    appCategory: "office",
    barcodeLookupStatus: "resolved",
    brand: "Lumina",
    imageUrl: "https://images.barcodelookup.com/example.png",
    sourceCategoryRaw: "Office Lighting",
  });
});

it("omits appCategory when the item already has a concrete category", () => {
  expect(
    buildPendingEnrichmentPatch(
      { ...basePendingItem, appCategory: "office" },
      resolvedProduct,
    ),
  ).toEqual({
    barcodeLookupStatus: "resolved",
    brand: "Lumina",
    imageUrl: "https://images.barcodelookup.com/example.png",
    sourceCategoryRaw: "Office Lighting",
  });
});

it("marks pending items as not-found when the lookup resolves to null", () => {
  expect(buildPendingEnrichmentPatch(basePendingItem, null)).toEqual({
    barcodeLookupStatus: "not-found",
  });
});

it("retries failed lookups within the configured bound and updates items sequentially", async () => {
  const lookupProduct = vi
    .fn<(_: string) => Promise<ProductMetadata | null>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(resolvedProduct);
  const updateItem = vi
    .fn<(id: string, input: object) => Promise<InventoryItem>>()
    .mockResolvedValue(basePendingItem);

  const result = await syncPendingEnrichmentQueue({
    items: [basePendingItem],
    lookupProduct,
    pendingEnrichmentIds: [basePendingItem.id],
    updateItem,
  });

  expect(lookupProduct).toHaveBeenCalledTimes(3);
  expect(updateItem).toHaveBeenCalledWith(basePendingItem.id, {
    appCategory: "office",
    barcodeLookupStatus: "resolved",
    brand: "Lumina",
    imageUrl: "https://images.barcodelookup.com/example.png",
    sourceCategoryRaw: "Office Lighting",
  });
  expect(result).toEqual({
    failedCount: 0,
    notFoundCount: 0,
    resolvedCount: 1,
    skippedCount: 0,
  });
});

it("leaves items pending when retries keep failing", async () => {
  const lookupProduct = vi
    .fn<(_: string) => Promise<ProductMetadata | null>>()
    .mockRejectedValue(new Error("offline"));
  const updateItem = vi
    .fn<(id: string, input: object) => Promise<InventoryItem>>()
    .mockResolvedValue(basePendingItem);

  const result = await syncPendingEnrichmentQueue({
    items: [basePendingItem],
    lookupProduct,
    pendingEnrichmentIds: [basePendingItem.id],
    updateItem,
  });

  expect(lookupProduct).toHaveBeenCalledTimes(3);
  expect(updateItem).not.toHaveBeenCalled();
  expect(result.failedCount).toBe(1);
});

it("skips non-pending items in the queued snapshot", async () => {
  const updateItem = vi
    .fn<(id: string, input: object) => Promise<InventoryItem>>()
    .mockResolvedValue(basePendingItem);

  const result = await syncPendingEnrichmentQueue({
    items: [{ ...basePendingItem, barcodeLookupStatus: "resolved" }],
    pendingEnrichmentIds: [basePendingItem.id],
    updateItem,
  });

  expect(updateItem).not.toHaveBeenCalled();
  expect(result.skippedCount).toBe(1);
});
