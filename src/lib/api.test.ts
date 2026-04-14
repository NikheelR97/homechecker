import { API_TIMEOUT_MS } from "@/lib/constants";
import { dbClearAllForTests, dbGetBarcodeCache, dbResetForTests } from "@/lib/db";
import { fetchProductByBarcode } from "@/lib/api";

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

function createNotFoundResponse() {
  return {
    ok: false,
    status: 404,
    json: () =>
      Promise.resolve({
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: "No product was found for this barcode.",
        },
      }),
  };
}

function createRateLimitResponse(status = 429) {
  return {
    ok: false,
    status,
    json: () =>
      Promise.resolve({
        ok: false,
        error: {
          code: "RATE_LIMIT",
          message: "Barcode Lookup rate limit reached.",
        },
      }),
  };
}

function createUnexpectedSuccessPayload(status = 500) {
  return {
    ok: false,
    status,
    json: () =>
      Promise.resolve({
        ok: true,
        product: {
          barcode: "12345678",
          title: "Desk Lamp",
          brand: null,
          categoryRaw: null,
          imageUrl: null,
          manufacturer: null,
          source: "barcodelookup",
        },
      }),
  };
}

async function resetBarcodeApiTestState() {
  await dbResetForTests();
  vi.stubGlobal("fetch", vi.fn());
}

async function clearBarcodeApiTestState() {
  vi.useRealTimers();
  await dbClearAllForTests();
  vi.unstubAllGlobals();
}

describe("fetchProductByBarcode cache behavior", () => {
  beforeEach(async () => {
    await resetBarcodeApiTestState();
  });

  afterEach(async () => {
    await clearBarcodeApiTestState();
  });

  it("returns cached products before hitting the route", async () => {
    const firstFetch = vi.fn().mockResolvedValue(createSuccessResponse());

    vi.stubGlobal("fetch", firstFetch);

    const firstProduct = await fetchProductByBarcode("12345678");
    const secondProduct = await fetchProductByBarcode("12345678");

    expect(firstProduct?.title).toBe("Desk Lamp");
    expect(secondProduct?.title).toBe("Desk Lamp");
    expect(firstFetch).toHaveBeenCalledTimes(1);
    await expect(dbGetBarcodeCache("12345678")).resolves.toBeDefined();
  });
});

describe("fetchProductByBarcode error handling", () => {
  beforeEach(async () => {
    await resetBarcodeApiTestState();
  });

  afterEach(async () => {
    await clearBarcodeApiTestState();
  });

  it("returns null for a typed NOT_FOUND response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(createNotFoundResponse()));

    await expect(fetchProductByBarcode("12345678")).resolves.toBeNull();
  });

  it("throws a timeout error when the route request aborts", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        (_input: string, init?: RequestInit) =>
          new Promise((_, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          }),
      ),
    );

    const requestPromise = fetchProductByBarcode("12345678");
    const rejection = expect(requestPromise).rejects.toMatchObject({
      code: "TIMEOUT",
    });

    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS + 10);

    await rejection;
    vi.useRealTimers();
  });
});

describe("fetchProductByBarcode route error branches", () => {
  beforeEach(async () => {
    await resetBarcodeApiTestState();
  });

  afterEach(async () => {
    await clearBarcodeApiTestState();
  });

  it("throws typed route errors that are not NOT_FOUND", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(createRateLimitResponse()));

    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "RATE_LIMIT",
    });
  });

  it("maps unexpected non-2xx success bodies to network-level failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(createUnexpectedSuccessPayload()),
    );

    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "NETWORK",
    });
  });
});

describe("fetchProductByBarcode parse error branches", () => {
  beforeEach(async () => {
    await resetBarcodeApiTestState();
  });

  afterEach(async () => {
    await clearBarcodeApiTestState();
  });

  it("rejects malformed JSON payloads and generic network failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.reject(new SyntaxError("bad json")),
        })
        .mockRejectedValueOnce(new Error("offline")),
    );

    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "NETWORK",
    });
  });

  it("rejects valid JSON with an invalid contract and generic json parser failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ product: { title: "Missing ok flag" } }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.reject(new Error("reader failed")),
        }),
    );

    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });
});

describe("fetchProductByBarcode typed 200 error payloads", () => {
  beforeEach(async () => {
    await resetBarcodeApiTestState();
  });

  afterEach(async () => {
    await clearBarcodeApiTestState();
  });

  it("rejects typed error payloads returned with a 200 response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            ok: false,
            error: {
              code: "RATE_LIMIT",
              message: "Barcode Lookup rate limit reached.",
            },
          }),
      }),
    );

    await expect(fetchProductByBarcode("12345678")).rejects.toMatchObject({
      code: "RATE_LIMIT",
    });
  });
});
