import {
  API_TIMEOUT_MS,
  BARCODE_CACHE_TTL_MS,
  MAX_BARCODE_LOOKUP_IMAGES,
} from "@/lib/constants";
import {
  BarcodeApiResponseSchema,
  BarcodeLookupResponseSchema,
  createBarcodeCacheEntry,
  getBarcodeRequestTimeout,
  isExpiredBarcodeCacheEntry,
  normalizeBarcodeLookupProduct,
} from "@/schemas/product.schema";

describe("product schema core normalization", () => {
  it("normalizes the first Barcode Lookup product into app metadata", () => {
    const parsedResponse = BarcodeLookupResponseSchema.parse({
      products: [
        {
          barcode_number: "12345678",
          title: " Premium Lamp ",
          category: " Home & Garden > Decor ",
          manufacturer: " Bright Co ",
          brand: " Bright Co ",
          images: ["https://images.barcodelookup.com/1234/example.jpg"],
        },
      ],
    });

    expect(normalizeBarcodeLookupProduct(parsedResponse.products[0])).toEqual({
      barcode: "12345678",
      title: "Premium Lamp",
      brand: "Bright Co",
      categoryRaw: "Home & Garden > Decor",
      imageUrl: "https://images.barcodelookup.com/1234/example.jpg",
      manufacturer: "Bright Co",
      source: "barcodelookup",
    });
  });

  it("rejects barcode payloads with too many images", () => {
    expect(() =>
      BarcodeLookupResponseSchema.parse({
        products: [
          {
            barcode_number: "12345678",
            title: "Lamp",
            images: Array.from(
              { length: MAX_BARCODE_LOOKUP_IMAGES + 1 },
              (_, index) => `https://images.barcodelookup.com/1234/${index}.jpg`,
            ),
          },
        ],
      }),
    ).toThrow();
  });
});

describe("product schema optional field normalization", () => {
  it("normalizes missing and blank provider fields to null", () => {
    expect(
      normalizeBarcodeLookupProduct({
        barcode_number: "12345678",
        title: "Shelf Bin",
        brand: "   ",
        category: undefined,
        manufacturer: null,
        images: undefined,
      }),
    ).toEqual({
      barcode: "12345678",
      title: "Shelf Bin",
      brand: null,
      categoryRaw: null,
      imageUrl: null,
      manufacturer: null,
      source: "barcodelookup",
    });
  });

  it("rejects overlong provider text and blank image urls", () => {
    expect(() =>
      normalizeBarcodeLookupProduct({
        barcode_number: "12345678",
        title: "Shelf Bin",
        brand: "a".repeat(121),
        category: "Storage",
        manufacturer: "Maker",
        images: undefined,
      }),
    ).toThrow();
    expect(
      normalizeBarcodeLookupProduct({
        barcode_number: "12345678",
        title: "Shelf Bin",
        brand: null,
        category: "Storage",
        manufacturer: null,
        images: [" "],
      } as never),
    ).toMatchObject({
      imageUrl: null,
    });
  });
});

describe("product schema cache and contract checks", () => {
  it("creates a bounded cache entry and validates the API contract", () => {
    const cacheEntry = createBarcodeCacheEntry({
      barcode: "12345678",
      title: "Lamp",
      brand: null,
      categoryRaw: null,
      imageUrl: null,
      manufacturer: null,
      source: "barcodelookup",
    });

    expect(new Date(cacheEntry.expiresAt).getTime()).toBeGreaterThan(
      new Date(cacheEntry.cachedAt).getTime(),
    );
    expect(
      new Date(cacheEntry.expiresAt).getTime() -
        new Date(cacheEntry.cachedAt).getTime(),
    ).toBeLessThanOrEqual(BARCODE_CACHE_TTL_MS + 1_000);
    expect(
      BarcodeApiResponseSchema.parse({
        ok: false,
        error: {
          code: "TIMEOUT",
          message: "Barcode lookup timed out.",
        },
      }),
    ).toMatchObject({
      ok: false,
    });
    expect(getBarcodeRequestTimeout()).toBe(API_TIMEOUT_MS);
  });

  it("detects expired cache entries", () => {
    expect(
      isExpiredBarcodeCacheEntry({
        barcode: "12345678",
        product: {
          barcode: "12345678",
          title: "Lamp",
          brand: null,
          categoryRaw: null,
          imageUrl: null,
          manufacturer: null,
          source: "barcodelookup",
        },
        cachedAt: "2026-01-01T00:00:00.000Z",
        expiresAt: "2025-01-01T00:00:00.000Z",
      }),
    ).toBe(true);
  });
});
