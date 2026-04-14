import { z } from "zod";

import {
  MAX_BARCODE_LENGTH,
  MAX_BRAND_LENGTH,
  MAX_IMAGE_URL_LENGTH,
  MAX_ITEMS,
  MAX_ITEM_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_QUANTITY,
  VALID_BARCODE_LENGTHS,
} from "@/lib/constants";
import {
  APP_CATEGORY_VALUES,
  BARCODE_LOOKUP_STATUS_VALUES,
  INVENTORY_SOURCE_VALUES,
  ROOM_VALUES,
} from "@/types";

function isSupportedBarcodeLength(value: string) {
  return VALID_BARCODE_LENGTHS.some((length) => length === value.length);
}

const barcodePattern = /^\d+$/;

export const BarcodeSchema = z
  .string()
  .trim()
  .min(1, "Barcode is required")
  .max(MAX_BARCODE_LENGTH, "Barcode exceeds the allowed length")
  .refine((value) => barcodePattern.test(value), {
    message: "Barcode must contain digits only",
  })
  .refine(isSupportedBarcodeLength, {
    message: "Barcode length is unsupported",
  });

export const NullableBarcodeSchema = BarcodeSchema.nullable();

const OptionalTextSchema = z
  .string()
  .trim()
  .max(MAX_NOTES_LENGTH, "Notes exceed the allowed length");

const OptionalBrandSchema = z
  .string()
  .trim()
  .min(1, "Brand cannot be empty")
  .max(MAX_BRAND_LENGTH, "Brand exceeds the allowed length")
  .nullable();

const OptionalCategoryTextSchema = z
  .string()
  .trim()
  .min(1, "Source category cannot be empty")
  .max(MAX_ITEM_NAME_LENGTH, "Source category exceeds the allowed length")
  .nullable();

const OptionalImageUrlSchema = z
  .string()
  .url("Image URL must be valid")
  .max(MAX_IMAGE_URL_LENGTH, "Image URL exceeds the allowed length")
  .nullable();

export const InventoryItemSchema = z.object({
  id: z.uuid("Item id must be a UUID"),
  barcode: NullableBarcodeSchema,
  name: z
    .string()
    .trim()
    .min(1, "Item name is required")
    .max(MAX_ITEM_NAME_LENGTH, "Item name exceeds the allowed length"),
  brand: OptionalBrandSchema,
  appCategory: z.enum(APP_CATEGORY_VALUES),
  sourceCategoryRaw: OptionalCategoryTextSchema,
  room: z.enum(ROOM_VALUES),
  quantity: z
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least one")
    .max(MAX_QUANTITY, "Quantity exceeds the allowed maximum"),
  notes: OptionalTextSchema,
  imageUrl: OptionalImageUrlSchema,
  source: z.enum(INVENTORY_SOURCE_VALUES),
  barcodeLookupStatus: z.enum(BARCODE_LOOKUP_STATUS_VALUES),
  createdAt: z.string().datetime("createdAt must be an ISO timestamp"),
  updatedAt: z.string().datetime("updatedAt must be an ISO timestamp"),
});

export const CreateItemInputSchema = InventoryItemSchema.omit({
  createdAt: true,
  id: true,
  updatedAt: true,
});

export const UpdateItemInputSchema = CreateItemInputSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: "At least one item field must be provided",
  },
);

export const InventoryItemArraySchema = z
  .array(InventoryItemSchema)
  .max(MAX_ITEMS, "Item collection exceeds the allowed maximum");
