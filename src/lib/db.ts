import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import { invariant } from "@/lib/assert";
import { MAX_ITEMS } from "@/lib/constants";
import { InventoryItemSchema } from "@/schemas/item.schema";
import {
  BarcodeCacheEntrySchema,
  createBarcodeCacheEntry,
  isExpiredBarcodeCacheEntry,
} from "@/schemas/product.schema";
import type { BarcodeCacheEntry, InventoryItem, ProductMetadata } from "@/types";

const DB_NAME = "home-inventory";
const DB_VERSION = 1;
const ITEM_STORE = "items";
const BARCODE_CACHE_STORE = "barcodeCache";

type HomeInventoryDbSchema = DBSchema & {
  items: {
    key: string;
    value: InventoryItem;
    indexes: {
      appCategory: InventoryItem["appCategory"];
      room: InventoryItem["room"];
      updatedAt: InventoryItem["updatedAt"];
      barcodeLookupStatus: InventoryItem["barcodeLookupStatus"];
    };
  };
  barcodeCache: {
    key: string;
    value: BarcodeCacheEntry;
    indexes: {
      expiresAt: BarcodeCacheEntry["expiresAt"];
    };
  };
};

let dbPromise: Promise<IDBPDatabase<HomeInventoryDbSchema>> | null = null;

function deleteDatabase(name: string) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);

    request.onerror = () => {
      reject(request.error ?? new Error("Failed to delete IndexedDB database"));
    };
    request.onblocked = () => {
      reject(new Error("IndexedDB database deletion was blocked"));
    };
    request.onsuccess = () => {
      resolve();
    };
  });
}

function createDatabase() {
  return openDB<HomeInventoryDbSchema>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(ITEM_STORE)) {
        const itemStore = database.createObjectStore(ITEM_STORE, {
          keyPath: "id",
        });

        itemStore.createIndex("appCategory", "appCategory");
        itemStore.createIndex("room", "room");
        itemStore.createIndex("updatedAt", "updatedAt");
        itemStore.createIndex("barcodeLookupStatus", "barcodeLookupStatus");
      }

      if (!database.objectStoreNames.contains(BARCODE_CACHE_STORE)) {
        const barcodeCacheStore = database.createObjectStore(BARCODE_CACHE_STORE, {
          keyPath: "barcode",
        });

        barcodeCacheStore.createIndex("expiresAt", "expiresAt");
      }
    },
  });
}

async function getDatabase() {
  dbPromise ??= createDatabase();

  return dbPromise;
}

export async function dbGetAllItems() {
  const database = await getDatabase();
  const items = await database.getAll(ITEM_STORE);

  return items.map((item) => InventoryItemSchema.parse(item));
}

export async function dbGetItem(id: string) {
  invariant(id.trim().length > 0, "Item id is required");

  const database = await getDatabase();
  const item = await database.get(ITEM_STORE, id);

  return item ? InventoryItemSchema.parse(item) : undefined;
}

export async function dbPutItem(item: InventoryItem) {
  const validatedItem = InventoryItemSchema.parse(item);
  const database = await getDatabase();

  await database.put(ITEM_STORE, validatedItem);

  return validatedItem;
}

export async function dbAddItem(item: InventoryItem) {
  const validatedItem = InventoryItemSchema.parse(item);
  const database = await getDatabase();
  const transaction = database.transaction(ITEM_STORE, "readwrite");
  const itemCount = await transaction.store.count();

  if (itemCount >= MAX_ITEMS) {
    transaction.abort();
    throw new Error("Inventory is at capacity");
  }

  await transaction.store.put(validatedItem);
  await transaction.done;

  return validatedItem;
}

export async function dbDeleteItem(id: string) {
  invariant(id.trim().length > 0, "Item id is required");

  const database = await getDatabase();

  await database.delete(ITEM_STORE, id);
}

export async function dbPutBarcodeCache(product: ProductMetadata) {
  const validatedEntry = createBarcodeCacheEntry(product);
  const database = await getDatabase();

  await database.put(BARCODE_CACHE_STORE, validatedEntry);

  return validatedEntry;
}

export async function dbGetBarcodeCache(barcode: string) {
  invariant(barcode.trim().length > 0, "Barcode is required");

  const database = await getDatabase();
  const cachedEntry = await database.get(BARCODE_CACHE_STORE, barcode);

  if (!cachedEntry) {
    return undefined;
  }

  const validatedEntry = BarcodeCacheEntrySchema.parse(cachedEntry);

  if (!isExpiredBarcodeCacheEntry(validatedEntry)) {
    return validatedEntry;
  }

  await database.delete(BARCODE_CACHE_STORE, barcode);

  return undefined;
}

export async function dbDeleteBarcodeCache(barcode: string) {
  invariant(barcode.trim().length > 0, "Barcode is required");

  const database = await getDatabase();

  await database.delete(BARCODE_CACHE_STORE, barcode);
}

export async function dbClearAllForTests() {
  const database = await getDatabase();

  await database.clear(ITEM_STORE);
  await database.clear(BARCODE_CACHE_STORE);
}

export async function dbResetForTests() {
  if (dbPromise) {
    const database = await dbPromise;
    database.close();
  }

  dbPromise = null;

  await deleteDatabase(DB_NAME);
}
