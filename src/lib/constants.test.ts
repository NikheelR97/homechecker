import {
  API_TIMEOUT_MS,
  MAX_BARCODE_SCAN_QUEUE,
  MAX_ITEMS,
  MAX_ITEM_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_QUANTITY,
  OFFLINE_SYNC_RETRY_MAX,
} from "@/lib/constants";

describe("constants", () => {
  it("keeps inventory and text caps positive", () => {
    expect(MAX_ITEMS).toBeGreaterThan(0);
    expect(MAX_ITEM_NAME_LENGTH).toBeGreaterThan(0);
    expect(MAX_NOTES_LENGTH).toBeGreaterThan(MAX_ITEM_NAME_LENGTH);
  });

  it("keeps quantity and queue limits bounded", () => {
    expect(MAX_QUANTITY).toBeLessThan(MAX_ITEMS);
    expect(MAX_BARCODE_SCAN_QUEUE).toBeGreaterThan(0);
    expect(OFFLINE_SYNC_RETRY_MAX).toBeGreaterThan(0);
  });

  it("keeps timeouts within a responsive mobile range", () => {
    expect(API_TIMEOUT_MS).toBeGreaterThanOrEqual(1_000);
    expect(API_TIMEOUT_MS).toBeLessThanOrEqual(10_000);
  });
});
