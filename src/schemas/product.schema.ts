import { z } from "zod";

import {
  API_TIMEOUT_MS,
  BARCODE_CACHE_TTL_MS,
  MAX_BARCODE_LOOKUP_IMAGES,
  MAX_BARCODE_LOOKUP_PRODUCTS,
  MAX_BRAND_LENGTH,
  MAX_IMAGE_URL_LENGTH,
  MAX_ITEM_NAME_LENGTH,
  MAX_MANUFACTURER_LENGTH,
} from "@/lib/constants";
import { BarcodeSchema } from "@/schemas/item.schema";
import { BARCODE_API_ERROR_CODE_VALUES, type ProductMetadata } from "@/types";

function normalizeExternalText(
  value: string | null | undefined,
  maxLength: number,
) {
  if (value == null) {
    return null;
  }

  const trimmedValue = value.trim();

  if (trimmedValue.length === 0) {
    return null;
  }

  if (trimmedValue.length > maxLength) {
    throw new Error("External text field exceeds the allowed maximum");
  }

  return trimmedValue;
}

function normalizeImageUrl(value: string | null | undefined) {
  if (value == null) {
    return null;
  }

  const trimmedValue = value.trim();

  if (trimmedValue.length === 0) {
    return null;
  }

  return z
    .string()
    .url("Image URL must be valid")
    .max(MAX_IMAGE_URL_LENGTH, "Image URL exceeds the allowed length")
    .parse(trimmedValue);
}

const NullableExternalStringSchema = z
  .string()
  .trim()
  .max(MAX_ITEM_NAME_LENGTH)
  .nullable()
  .optional();

const NullableBrandSchema = z
  .string()
  .trim()
  .max(MAX_BRAND_LENGTH)
  .nullable()
  .optional();

const NullableManufacturerSchema = z
  .string()
  .trim()
  .max(MAX_MANUFACTURER_LENGTH)
  .nullable()
  .optional();

const ExternalImageSchema = z
  .string()
  .url("Image URL must be valid")
  .max(MAX_IMAGE_URL_LENGTH);

export const BarcodeLookupProductSchema = z
  .object({
    barcode_number: BarcodeSchema,
    title: z
      .string()
      .trim()
      .min(1, "Product title is required")
      .max(MAX_ITEM_NAME_LENGTH, "Product title exceeds the allowed length"),
    category: NullableExternalStringSchema,
    manufacturer: NullableManufacturerSchema,
    brand: NullableBrandSchema,
    images: z.array(ExternalImageSchema).max(MAX_BARCODE_LOOKUP_IMAGES).optional(),
  })
  .passthrough();

export const BarcodeLookupResponseSchema = z.object({
  products: z
    .array(BarcodeLookupProductSchema)
    .min(1, "Barcode Lookup returned no products")
    .max(MAX_BARCODE_LOOKUP_PRODUCTS, "Barcode Lookup returned too many products"),
});

export const ProductMetadataSchema = z.object({
  barcode: BarcodeSchema,
  title: z
    .string()
    .trim()
    .min(1, "Product title is required")
    .max(MAX_ITEM_NAME_LENGTH, "Product title exceeds the allowed length"),
  brand: z
    .string()
    .trim()
    .min(1, "Brand cannot be empty")
    .max(MAX_BRAND_LENGTH, "Brand exceeds the allowed length")
    .nullable(),
  categoryRaw: z
    .string()
    .trim()
    .min(1, "Category cannot be empty")
    .max(MAX_ITEM_NAME_LENGTH, "Category exceeds the allowed length")
    .nullable(),
  imageUrl: z
    .string()
    .url("Image URL must be valid")
    .max(MAX_IMAGE_URL_LENGTH, "Image URL exceeds the allowed length")
    .nullable(),
  manufacturer: z
    .string()
    .trim()
    .min(1, "Manufacturer cannot be empty")
    .max(MAX_MANUFACTURER_LENGTH, "Manufacturer exceeds the allowed length")
    .nullable(),
  source: z.literal("barcodelookup"),
});

export const BarcodeApiErrorSchema = z.object({
  code: z.enum(BARCODE_API_ERROR_CODE_VALUES),
  message: z
    .string()
    .trim()
    .min(1, "Error message is required")
    .max(MAX_ITEM_NAME_LENGTH, "Error message exceeds the allowed length"),
});

export const BarcodeApiResponseSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    product: ProductMetadataSchema,
  }),
  z.object({
    ok: z.literal(false),
    error: BarcodeApiErrorSchema,
  }),
]);

export const BarcodeCacheEntrySchema = z.object({
  barcode: BarcodeSchema,
  product: ProductMetadataSchema,
  cachedAt: z.string().datetime("cachedAt must be an ISO timestamp"),
  expiresAt: z.string().datetime("expiresAt must be an ISO timestamp"),
});

export function normalizeBarcodeLookupProduct(
  product: z.infer<typeof BarcodeLookupProductSchema>,
): ProductMetadata {
  return ProductMetadataSchema.parse({
    barcode: product.barcode_number,
    title: product.title.trim(),
    brand: normalizeExternalText(product.brand ?? null, MAX_BRAND_LENGTH),
    categoryRaw: normalizeExternalText(product.category ?? null, MAX_ITEM_NAME_LENGTH),
    imageUrl: normalizeImageUrl(product.images?.[0] ?? null),
    manufacturer: normalizeExternalText(
      product.manufacturer ?? null,
      MAX_MANUFACTURER_LENGTH,
    ),
    source: "barcodelookup",
  });
}

export function createBarcodeCacheEntry(product: ProductMetadata) {
  const cachedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + BARCODE_CACHE_TTL_MS).toISOString();

  return BarcodeCacheEntrySchema.parse({
    barcode: product.barcode,
    product,
    cachedAt,
    expiresAt,
  });
}

export function isExpiredBarcodeCacheEntry(
  entry: z.infer<typeof BarcodeCacheEntrySchema>,
) {
  const expiresAt = new Date(entry.expiresAt).getTime();

  return Number.isNaN(expiresAt) || expiresAt <= Date.now();
}

export function getBarcodeRequestTimeout() {
  return Math.max(1_000, API_TIMEOUT_MS);
}
