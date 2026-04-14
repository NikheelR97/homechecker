import { API_TIMEOUT_MS } from "@/lib/constants";
import { dbGetBarcodeCache, dbPutBarcodeCache } from "@/lib/db";
import { BarcodeSchema } from "@/schemas/item.schema";
import { BarcodeApiResponseSchema } from "@/schemas/product.schema";
import type {
  BarcodeApiError,
  BarcodeApiErrorCode,
  BarcodeApiResponse,
  ProductMetadata,
} from "@/types";

const BARCODE_API_PATH = "/api/barcode";

function createBarcodeApiUrl(code: string) {
  const params = new URLSearchParams({ code });

  return `${BARCODE_API_PATH}?${params.toString()}`;
}

function buildBarcodeApiError(
  code: BarcodeApiErrorCode,
  message: string,
): BarcodeApiError {
  return { code, message };
}

function mapUnexpectedStatus(status: number) {
  if (status === 429) {
    return buildBarcodeApiError("RATE_LIMIT", "Barcode Lookup rate limit reached.");
  }

  if (status >= 500) {
    return buildBarcodeApiError("NETWORK", "Barcode Lookup is unavailable.");
  }

  return buildBarcodeApiError(
    "INVALID_RESPONSE",
    "Barcode API returned an unexpected response.",
  );
}

export class BarcodeApiClientError extends Error {
  code: BarcodeApiErrorCode;

  constructor(error: BarcodeApiError) {
    super(error.message);
    this.code = error.code;
    this.name = "BarcodeApiClientError";
  }
}

async function readCachedProduct(code: string) {
  try {
    const cachedEntry = await dbGetBarcodeCache(code);

    return cachedEntry?.product ?? null;
  } catch {
    return null;
  }
}

async function cacheProductBestEffort(product: ProductMetadata) {
  try {
    await dbPutBarcodeCache(product);
  } catch {
    return;
  }
}

async function parseBarcodeApiResponse(response: Response): Promise<BarcodeApiResponse> {
  try {
    const body: unknown = await response.json();
    const parsedBody = BarcodeApiResponseSchema.safeParse(body);

    if (!parsedBody.success) {
      throw new BarcodeApiClientError(
        buildBarcodeApiError("INVALID_RESPONSE", "Barcode API returned invalid JSON."),
      );
    }

    return parsedBody.data;
  } catch (error) {
    if (error instanceof BarcodeApiClientError) {
      throw error;
    }

    if (error instanceof SyntaxError) {
      throw new BarcodeApiClientError(
        buildBarcodeApiError("INVALID_RESPONSE", "Barcode API returned malformed JSON."),
      );
    }

    throw new BarcodeApiClientError(
      buildBarcodeApiError("INVALID_RESPONSE", "Barcode API could not be parsed."),
    );
  }
}

function resolveBarcodeApiResponse(
  response: Response,
  parsedResponse: BarcodeApiResponse,
) {
  if (!response.ok) {
    const error =
      parsedResponse.ok === false ? parsedResponse.error : mapUnexpectedStatus(response.status);

    if (error.code === "NOT_FOUND") {
      return null;
    }

    throw new BarcodeApiClientError(error);
  }

  if (!parsedResponse.ok) {
    if (parsedResponse.error.code === "NOT_FOUND") {
      return null;
    }

    throw new BarcodeApiClientError(parsedResponse.error);
  }

  return parsedResponse.product;
}

async function fetchFreshProduct(code: string) {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(createBarcodeApiUrl(code), {
      method: "GET",
      signal: controller.signal,
    });
    const parsedResponse = await parseBarcodeApiResponse(response);

    return resolveBarcodeApiResponse(response, parsedResponse);
  } catch (error) {
    if (error instanceof BarcodeApiClientError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new BarcodeApiClientError(
        buildBarcodeApiError("TIMEOUT", "Barcode lookup timed out."),
      );
    }

    throw new BarcodeApiClientError(
      buildBarcodeApiError("NETWORK", "Unable to reach the barcode service."),
    );
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

export async function fetchProductByBarcode(code: string): Promise<ProductMetadata | null> {
  const validatedCode = BarcodeSchema.parse(code);
  const cachedProduct = await readCachedProduct(validatedCode);

  if (cachedProduct) {
    return cachedProduct;
  }

  const product = await fetchFreshProduct(validatedCode);

  if (product) {
    await cacheProductBestEffort(product);
  }

  return product;
}
