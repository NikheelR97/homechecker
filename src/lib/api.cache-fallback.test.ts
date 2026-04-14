function createSuccessResponse() {
  return {
    ok: true,
    status: 200,
    json: () =>
      Promise.resolve({
        ok: true,
        product: {
          barcode: "12345678",
          title: "Desk Lamp",
          brand: "Lumina",
          categoryRaw: "Decor",
          imageUrl: null,
          manufacturer: "Lumina",
          source: "barcodelookup",
        },
      }),
  };
}

async function importApiWithDbMocks(options: {
  dbGetBarcodeCache?: ReturnType<typeof vi.fn>;
  dbPutBarcodeCache?: ReturnType<typeof vi.fn>;
}) {
  const dbGetBarcodeCache =
    options.dbGetBarcodeCache ?? vi.fn().mockResolvedValue(undefined);
  const dbPutBarcodeCache =
    options.dbPutBarcodeCache ?? vi.fn().mockResolvedValue(undefined);

  vi.doMock("@/lib/db", () => ({
    dbGetBarcodeCache,
    dbPutBarcodeCache,
  }));

  const apiModule = await import("@/lib/api");

  return {
    ...apiModule,
    dbGetBarcodeCache,
    dbPutBarcodeCache,
  };
}

describe("fetchProductByBarcode cache fallbacks", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock("@/lib/db");
    vi.resetModules();
  });

  it("falls back to the network when cache reads fail", async () => {
    const dbGetBarcodeCache = vi.fn().mockRejectedValue(new Error("blocked"));

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(createSuccessResponse()));

    const { fetchProductByBarcode } = await importApiWithDbMocks({
      dbGetBarcodeCache,
    });

    await expect(fetchProductByBarcode("12345678")).resolves.toMatchObject({
      title: "Desk Lamp",
    });
  });

  it("returns the fetched product when cache writes fail", async () => {
    const dbPutBarcodeCache = vi.fn().mockRejectedValue(new Error("blocked"));

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(createSuccessResponse()));

    const { fetchProductByBarcode } = await importApiWithDbMocks({
      dbPutBarcodeCache,
    });

    await expect(fetchProductByBarcode("12345678")).resolves.toMatchObject({
      title: "Desk Lamp",
    });
  });
});
