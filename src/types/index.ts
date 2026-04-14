export const ROOM_VALUES = [
  "kitchen",
  "bedroom",
  "bathroom",
  "living-room",
  "office",
  "other",
] as const;

export const APP_CATEGORY_VALUES = [
  "electronics",
  "appliances",
  "furniture",
  "kitchen",
  "bathroom",
  "office",
  "decor",
  "tools",
  "storage",
  "other",
] as const;

export const INVENTORY_SORT_VALUES = [
  "updated-desc",
  "name-asc",
  "quantity-desc",
] as const;

export const INVENTORY_SOURCE_VALUES = ["scan", "manual"] as const;

export const BARCODE_LOOKUP_STATUS_VALUES = [
  "resolved",
  "pending",
  "not-found",
  "manual",
] as const;

export const BARCODE_API_ERROR_CODE_VALUES = [
  "NOT_FOUND",
  "RATE_LIMIT",
  "TIMEOUT",
  "NETWORK",
  "INVALID_RESPONSE",
  "CONFIGURATION",
] as const;

export type Room = typeof ROOM_VALUES[number];
export type AppCategory = typeof APP_CATEGORY_VALUES[number];
export type InventorySort = typeof INVENTORY_SORT_VALUES[number];
export type InventorySource = typeof INVENTORY_SOURCE_VALUES[number];
export type BarcodeLookupStatus = typeof BARCODE_LOOKUP_STATUS_VALUES[number];
export type BarcodeApiErrorCode = typeof BARCODE_API_ERROR_CODE_VALUES[number];

export type InventoryItem = {
  id: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  appCategory: AppCategory;
  sourceCategoryRaw: string | null;
  room: Room;
  quantity: number;
  notes: string;
  imageUrl: string | null;
  source: InventorySource;
  barcodeLookupStatus: BarcodeLookupStatus;
  createdAt: string;
  updatedAt: string;
};

export type CreateItemInput = {
  barcode: string | null;
  name: string;
  brand: string | null;
  appCategory: AppCategory;
  sourceCategoryRaw: string | null;
  room: Room;
  quantity: number;
  notes: string;
  imageUrl: string | null;
  source: InventorySource;
  barcodeLookupStatus: BarcodeLookupStatus;
};

export type UpdateItemInput = Partial<
  Pick<
    InventoryItem,
    | "barcode"
    | "name"
    | "brand"
    | "appCategory"
    | "sourceCategoryRaw"
    | "room"
    | "quantity"
    | "notes"
    | "imageUrl"
    | "barcodeLookupStatus"
  >
>;

export type ProductMetadata = {
  barcode: string;
  title: string;
  brand: string | null;
  categoryRaw: string | null;
  imageUrl: string | null;
  manufacturer: string | null;
  source: "barcodelookup";
};

export type ManualEntryReason = "manual" | "not-found" | "pending";

export type ScanSheetState =
  | { kind: "closed" }
  | { kind: "loading"; barcode: string }
  | { kind: "resolved"; barcode: string; product: ProductMetadata }
  | { kind: "not-found"; barcode: string; message: string }
  | { kind: "pending"; barcode: string; message: string }
  | { kind: "manual" };

export type ScanSaveDraft =
  | {
      kind: "resolved";
      barcode: string;
      product: ProductMetadata;
      quantity: number;
      room: Room;
    }
  | {
      kind: "manual";
      appCategory: AppCategory;
      barcode: string | null;
      name: string;
      quantity: number;
      reason: ManualEntryReason;
      room: Room;
    };

export type BarcodeApiError = {
  code: BarcodeApiErrorCode;
  message: string;
};

export type BarcodeApiSuccessResponse = {
  ok: true;
  product: ProductMetadata;
};

export type BarcodeApiErrorResponse = {
  ok: false;
  error: BarcodeApiError;
};

export type BarcodeApiResponse =
  | BarcodeApiSuccessResponse
  | BarcodeApiErrorResponse;

export type BarcodeCacheEntry = {
  barcode: string;
  product: ProductMetadata;
  cachedAt: string;
  expiresAt: string;
};

export type InventoryFilters = {
  filterCategory: AppCategory | "all";
  searchQuery: string;
  sortBy: InventorySort;
};
