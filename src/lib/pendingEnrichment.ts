import { fetchProductByBarcode } from "@/lib/api";
import { invariant } from "@/lib/assert";
import { MAX_ITEMS, OFFLINE_SYNC_RETRY_MAX } from "@/lib/constants";
import { mapProductCategoryToAppCategory } from "@/lib/scanner";
import type { InventoryItem, ProductMetadata, UpdateItemInput } from "@/types";

type LookupProduct = (barcode: string) => Promise<ProductMetadata | null>;
type UpdateInventoryItem = (
  id: string,
  input: UpdateItemInput,
) => Promise<InventoryItem>;

type PendingEnrichmentResult = {
  failedCount: number;
  notFoundCount: number;
  resolvedCount: number;
  skippedCount: number;
};

type SyncPendingEnrichmentOptions = {
  items: InventoryItem[];
  lookupProduct?: LookupProduct;
  pendingEnrichmentIds: string[];
  updateItem: UpdateInventoryItem;
};

function buildPendingItemsSnapshot(
  items: InventoryItem[],
  pendingEnrichmentIds: string[],
) {
  const itemsById = new Map(items.map((item) => [item.id, item]));

  return pendingEnrichmentIds
    .slice(0, MAX_ITEMS)
    .map((itemId) => itemsById.get(itemId))
    .filter((item): item is InventoryItem => item !== undefined);
}

function resolveEnrichedCategory(
  item: InventoryItem,
  product: ProductMetadata,
) {
  if (item.appCategory !== "other" || product.categoryRaw === null) {
    return undefined;
  }

  return mapProductCategoryToAppCategory(product.categoryRaw);
}

export function buildPendingEnrichmentPatch(
  item: InventoryItem,
  product: ProductMetadata | null,
): UpdateItemInput {
  invariant(item.barcodeLookupStatus === "pending", "Item enrichment is not pending");
  invariant(item.barcode !== null, "Pending enrichment requires a barcode");

  if (product === null) {
    return { barcodeLookupStatus: "not-found" };
  }

  const patch: UpdateItemInput = {
    barcodeLookupStatus: "resolved",
    brand: item.brand ?? product.brand,
    imageUrl: item.imageUrl ?? product.imageUrl,
    sourceCategoryRaw: item.sourceCategoryRaw ?? product.categoryRaw,
  };

  const nextCategory = resolveEnrichedCategory(item, product);

  if (nextCategory !== undefined) {
    patch.appCategory = nextCategory;
  }

  return patch;
}

async function lookupProductWithRetry(
  barcode: string,
  lookupProduct: LookupProduct,
) {
  let attempt = 0;

  while (attempt < OFFLINE_SYNC_RETRY_MAX) {
    try {
      return await lookupProduct(barcode);
    } catch (error) {
      attempt += 1;

      if (attempt >= OFFLINE_SYNC_RETRY_MAX) {
        throw error;
      }
    }
  }

  throw new Error("Pending enrichment retry loop exceeded its configured bound");
}

async function syncPendingItem(
  item: InventoryItem,
  lookupProduct: LookupProduct,
  updateItem: UpdateInventoryItem,
) {
  if (item.barcodeLookupStatus !== "pending" || item.barcode === null) {
    return "skipped" as const;
  }

  const product = await lookupProductWithRetry(item.barcode, lookupProduct);

  await updateItem(item.id, buildPendingEnrichmentPatch(item, product));

  return product === null ? ("not-found" as const) : ("resolved" as const);
}

function buildEmptyPendingEnrichmentResult(): PendingEnrichmentResult {
  return {
    failedCount: 0,
    notFoundCount: 0,
    resolvedCount: 0,
    skippedCount: 0,
  };
}

function incrementPendingEnrichmentResult(
  result: PendingEnrichmentResult,
  outcome: "failed" | "not-found" | "resolved" | "skipped",
) {
  if (outcome === "failed") {
    result.failedCount += 1;
  } else if (outcome === "not-found") {
    result.notFoundCount += 1;
  } else if (outcome === "resolved") {
    result.resolvedCount += 1;
  } else {
    result.skippedCount += 1;
  }
}

export async function syncPendingEnrichmentQueue({
  items,
  lookupProduct = fetchProductByBarcode,
  pendingEnrichmentIds,
  updateItem,
}: SyncPendingEnrichmentOptions): Promise<PendingEnrichmentResult> {
  const result = buildEmptyPendingEnrichmentResult();
  const pendingItems = buildPendingItemsSnapshot(items, pendingEnrichmentIds);

  for (const item of pendingItems) {
    try {
      const outcome = await syncPendingItem(item, lookupProduct, updateItem);
      incrementPendingEnrichmentResult(result, outcome);
    } catch {
      incrementPendingEnrichmentResult(result, "failed");
    }
  }

  return result;
}
