import {
  clampScanQuantity,
  createItemInputFromScanDraft,
  hasReachedMaxScanQuantity,
  mapProductCategoryToAppCategory,
  suggestRoomForCategory,
} from "@/lib/scanner";
import { MAX_QUANTITY } from "@/lib/constants";

it("maps external product metadata into a resolved inventory input", () => {
  const input = createItemInputFromScanDraft({
    barcode: "737628064502",
    kind: "resolved",
    product: {
      barcode: "737628064502",
      title: "Desk Lamp",
      brand: "Lumina",
      categoryRaw: "Office Lighting",
      imageUrl: null,
      manufacturer: "Lumina",
      source: "barcodelookup",
    },
    quantity: 2,
    room: "office",
  });

  expect(input).toMatchObject({
    appCategory: "office",
    barcodeLookupStatus: "resolved",
    name: "Desk Lamp",
    quantity: 2,
    room: "office",
    source: "scan",
    sourceCategoryRaw: "Office Lighting",
  });
});

it("keeps pending and manual drafts distinct for retry behavior", () => {
  const pendingInput = createItemInputFromScanDraft({
    appCategory: "storage",
    barcode: "12345678",
    kind: "manual",
    name: "Storage Bin",
    quantity: 1,
    reason: "pending",
    room: "living-room",
  });
  const manualInput = createItemInputFromScanDraft({
    appCategory: "decor",
    barcode: null,
    kind: "manual",
    name: "Picture Frame",
    quantity: 1,
    reason: "manual",
    room: "living-room",
  });
  const notFoundInput = createItemInputFromScanDraft({
    appCategory: "other",
    barcode: "87654321",
    kind: "manual",
    name: "Mystery Box",
    quantity: 1,
    reason: "not-found",
    room: "other",
  });

  expect(pendingInput.barcodeLookupStatus).toBe("pending");
  expect(pendingInput.source).toBe("scan");
  expect(manualInput.barcodeLookupStatus).toBe("manual");
  expect(manualInput.source).toBe("manual");
  expect(notFoundInput.barcodeLookupStatus).toBe("not-found");
  expect(mapProductCategoryToAppCategory("Kitchen Pantry")).toBe("kitchen");
  expect(mapProductCategoryToAppCategory(null)).toBe("other");
  expect(suggestRoomForCategory("decor")).toBe("living-room");
  expect(suggestRoomForCategory("tools")).toBe("other");
  expect(clampScanQuantity(0)).toBe(1);
  expect(clampScanQuantity(MAX_QUANTITY + 5)).toBe(MAX_QUANTITY);
  expect(hasReachedMaxScanQuantity(MAX_QUANTITY - 1)).toBe(false);
  expect(hasReachedMaxScanQuantity(MAX_QUANTITY)).toBe(true);
});
