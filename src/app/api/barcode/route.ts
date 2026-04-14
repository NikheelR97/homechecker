import { NextResponse } from "next/server";

import { API_TIMEOUT_MS } from "@/lib/constants";
import { BarcodeSchema } from "@/schemas/item.schema";
import {
  BarcodeLookupResponseSchema,
  normalizeBarcodeLookupProduct,
} from "@/schemas/product.schema";
import type {
  BarcodeApiErrorCode,
  BarcodeApiResponse,
  ProductMetadata,
} from "@/types";

const BARCODE_LOOKUP_ENDPOINT = "https://api.barcodelookup.com/v3/products";

type UpstreamLookupError = {
  code: BarcodeApiErrorCode;
  message: string;
  status: number;
};

type UpstreamLookupResult =
  | { error: null; product: ProductMetadata }
  | { error: UpstreamLookupError; product: null };

function createErrorResponse(
  code: BarcodeApiErrorCode,
  message: string,
  status: number,
) {
  const body: BarcodeApiResponse = {
    ok: false,
    error: { code, message },
  };

  return NextResponse.json(body, { status });
}

function createUpstreamError(
  code: BarcodeApiErrorCode,
  message: string,
  status: number,
): UpstreamLookupResult {
  return {
    error: { code, message, status },
    product: null,
  };
}

function mapUpstreamStatus(status: number) {
  if (status === 404) {
    return createUpstreamError("NOT_FOUND", "No product was found for this barcode.", 404);
  }

  if (status === 429) {
    return createUpstreamError("RATE_LIMIT", "Barcode Lookup rate limit reached.", 429);
  }

  if (status === 401 || status === 403) {
    return createUpstreamError(
      "CONFIGURATION",
      "Barcode Lookup credentials are invalid.",
      502,
    );
  }

  return createUpstreamError("NETWORK", "Barcode Lookup is unavailable.", 502);
}

function createUpstreamUrl(code: string, apiKey: string) {
  const url = new URL(BARCODE_LOOKUP_ENDPOINT);

  url.searchParams.set("barcode", code);
  url.searchParams.set("formatted", "y");
  url.searchParams.set("key", apiKey);

  return url;
}

async function parseUpstreamProductResponse(
  response: Response,
): Promise<UpstreamLookupResult> {
  try {
    const body: unknown = await response.json();
    const parsedBody = BarcodeLookupResponseSchema.safeParse(body);

    if (!parsedBody.success) {
      return createUpstreamError(
        "INVALID_RESPONSE",
        "Barcode Lookup returned an unexpected payload.",
        502,
      );
    }

    return {
      error: null,
      product: normalizeBarcodeLookupProduct(parsedBody.data.products[0]),
    };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return createUpstreamError(
        "INVALID_RESPONSE",
        "Barcode Lookup returned invalid JSON.",
        502,
      );
    }

    return createUpstreamError(
      "INVALID_RESPONSE",
      "Barcode Lookup payload could not be parsed.",
      502,
    );
  }
}

async function loadUpstreamProduct(
  code: string,
  apiKey: string,
): Promise<UpstreamLookupResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(createUpstreamUrl(code, apiKey), {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return mapUpstreamStatus(response.status);
    }

    return parseUpstreamProductResponse(response);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return createUpstreamError("TIMEOUT", "Barcode lookup timed out.", 504);
    }

    return createUpstreamError("NETWORK", "Unable to reach Barcode Lookup.", 502);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsedCode = BarcodeSchema.safeParse(url.searchParams.get("code"));

  if (!parsedCode.success) {
    return createErrorResponse("NOT_FOUND", "A valid barcode is required.", 400);
  }

  const { env } = await import("@/lib/env");
  const upstreamProduct = await loadUpstreamProduct(
    parsedCode.data,
    env.BARCODE_LOOKUP_API_KEY,
  );

  if (upstreamProduct.error) {
    return createErrorResponse(
      upstreamProduct.error.code,
      upstreamProduct.error.message,
      upstreamProduct.error.status,
    );
  }

  return NextResponse.json({
    ok: true,
    product: upstreamProduct.product,
  } satisfies BarcodeApiResponse);
}
