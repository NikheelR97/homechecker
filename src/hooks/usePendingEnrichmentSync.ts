"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { syncPendingEnrichmentQueue } from "@/lib/pendingEnrichment";
import { useOffline } from "@/hooks/useOffline";
import { useInventoryStore } from "@/stores/inventoryStore";

type PendingEnrichmentSyncState = {
  hasHydrated: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
};

function shouldSyncPendingItems(
  hasHydrated: boolean,
  isOnline: boolean,
  pendingCount: number,
) {
  return hasHydrated && isOnline && pendingCount > 0;
}

async function runPendingEnrichmentSync() {
  const inventoryState = useInventoryStore.getState();

  if (inventoryState.pendingEnrichmentIds.length === 0) {
    return;
  }

  await syncPendingEnrichmentQueue({
    items: inventoryState.items,
    pendingEnrichmentIds: inventoryState.pendingEnrichmentIds,
    updateItem: inventoryState.updateItem,
  });
}

export function usePendingEnrichmentSync(): PendingEnrichmentSyncState {
  const hasHydrated = useInventoryStore((state) => state.hasHydrated);
  const hydrate = useInventoryStore((state) => state.hydrate);
  const pendingCount = useInventoryStore((state) => state.pendingEnrichmentIds.length);
  const { isOnline } = useOffline();
  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);
  const syncPendingItems = useEffectEvent(async () => {
    if (syncingRef.current) {
      return;
    }

    syncingRef.current = true;
    setIsSyncing(true);

    try {
      await runPendingEnrichmentSync();
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  });

  useEffect(() => {
    if (!hasHydrated) {
      void hydrate();
    }
  }, [hasHydrated, hydrate]);

  useEffect(() => {
    if (!shouldSyncPendingItems(hasHydrated, isOnline, pendingCount)) {
      return;
    }

    // fire-and-forget: reconnect enrichment should continue in the background.
    void syncPendingItems();
  }, [hasHydrated, isOnline, pendingCount]);

  return { hasHydrated, isOnline, isSyncing, pendingCount };
}
