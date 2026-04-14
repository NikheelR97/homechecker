import { invariant } from "@/lib/assert";
import { MAX_QUANTITY } from "@/lib/constants";
import { CreateItemInputSchema } from "@/schemas/item.schema";
import type {
  AppCategory,
  CreateItemInput,
  Room,
  ScanSaveDraft,
} from "@/types";

const categoryMappings: ReadonlyArray<{
  category: AppCategory;
  keywords: readonly string[];
}> = [
  { category: "electronics", keywords: ["audio", "camera", "computer", "device", "tv"] },
  { category: "appliances", keywords: ["appliance", "fridge", "microwave", "vacuum"] },
  { category: "furniture", keywords: ["chair", "desk", "furniture", "sofa", "table"] },
  { category: "kitchen", keywords: ["cook", "food", "kitchen", "pantry"] },
  { category: "bathroom", keywords: ["bath", "bathroom", "hygiene", "toiletry"] },
  { category: "office", keywords: ["office", "paper", "printer", "stationery"] },
  { category: "decor", keywords: ["art", "decor", "frame", "lighting"] },
  { category: "tools", keywords: ["diy", "hardware", "repair", "tool"] },
  { category: "storage", keywords: ["bin", "box", "container", "storage"] },
];

function normalizeCategory(value: string | null) {
  return value?.trim().toLocaleLowerCase() ?? "";
}

function findMatchingCategory(normalizedCategory: string) {
  for (const mapping of categoryMappings) {
    for (const keyword of mapping.keywords) {
      if (normalizedCategory.includes(keyword)) {
        return mapping.category;
      }
    }
  }

  return "other" satisfies AppCategory;
}

function resolveBarcodeLookupStatus(draft: ScanSaveDraft) {
  if (draft.kind === "resolved") {
    return "resolved" as const;
  }

  if (!draft.barcode) {
    return "manual" as const;
  }

  if (draft.reason === "pending") {
    return "pending" as const;
  }

  if (draft.reason === "not-found") {
    return "not-found" as const;
  }

  return "manual" as const;
}

function resolveItemSource(barcode: string | null) {
  return barcode ? "scan" : "manual";
}

export function clampScanQuantity(quantity: number) {
  invariant(Number.isFinite(quantity), "Quantity must be a finite number");

  return Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity)));
}

export function hasReachedMaxScanQuantity(quantity: number) {
  invariant(Number.isFinite(quantity), "Quantity must be a finite number");

  return Math.trunc(quantity) >= MAX_QUANTITY;
}

function assertQuantity(quantity: number) {
  invariant(Number.isInteger(quantity), "Quantity must be an integer");
  invariant(quantity >= 1, "Quantity must be at least one");
  invariant(quantity <= MAX_QUANTITY, "Quantity exceeds the allowed maximum");
}

export function mapProductCategoryToAppCategory(categoryRaw: string | null): AppCategory {
  const normalizedCategory = normalizeCategory(categoryRaw);

  if (normalizedCategory.length === 0) {
    return "other";
  }

  return findMatchingCategory(normalizedCategory);
}

export function suggestRoomForCategory(appCategory: AppCategory): Room {
  if (appCategory === "appliances" || appCategory === "kitchen") {
    return "kitchen";
  }

  if (appCategory === "bathroom") {
    return "bathroom";
  }

  if (appCategory === "electronics" || appCategory === "office") {
    return "office";
  }

  if (
    appCategory === "decor" ||
    appCategory === "furniture" ||
    appCategory === "storage"
  ) {
    return "living-room";
  }

  return "other";
}

export function createItemInputFromScanDraft(draft: ScanSaveDraft): CreateItemInput {
  assertQuantity(draft.quantity);

  if (draft.kind === "resolved") {
    return CreateItemInputSchema.parse({
      appCategory: mapProductCategoryToAppCategory(draft.product.categoryRaw),
      barcode: draft.barcode,
      barcodeLookupStatus: resolveBarcodeLookupStatus(draft),
      brand: draft.product.brand,
      imageUrl: draft.product.imageUrl,
      name: draft.product.title,
      notes: "",
      room: draft.room,
      source: resolveItemSource(draft.barcode),
      sourceCategoryRaw: draft.product.categoryRaw,
      quantity: draft.quantity,
    });
  }

  invariant(draft.name.trim().length > 0, "Manual item name is required");

  return CreateItemInputSchema.parse({
    appCategory: draft.appCategory,
    barcode: draft.barcode,
    barcodeLookupStatus: resolveBarcodeLookupStatus(draft),
    brand: null,
    imageUrl: null,
    name: draft.name.trim(),
    notes: "",
    room: draft.room,
    source: resolveItemSource(draft.barcode),
    sourceCategoryRaw: null,
    quantity: draft.quantity,
  });
}
