import { render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { usePendingEnrichmentSync } from "@/hooks/usePendingEnrichmentSync";
import { useInventoryStore } from "@/stores/inventoryStore";
import type { InventoryItem } from "@/types";

type SyncPendingEnrichmentQueueArgs = {
  items: InventoryItem[];
  pendingEnrichmentIds: string[];
  updateItem: (id: string, input: object) => Promise<InventoryItem>;
};

const syncPendingEnrichmentQueueMock = vi.fn<
  (options: SyncPendingEnrichmentQueueArgs) => Promise<void>
>();

vi.mock("@/lib/pendingEnrichment", () => ({
  syncPendingEnrichmentQueue: (options: SyncPendingEnrichmentQueueArgs) =>
    syncPendingEnrichmentQueueMock(options),
}));

function PendingEnrichmentHarness() {
  const { hasHydrated, isOnline, isSyncing, pendingCount } = usePendingEnrichmentSync();

  return (
    <div>
      <span>hydrated:{hasHydrated ? "yes" : "no"}</span>
      <span>online:{isOnline ? "yes" : "no"}</span>
      <span>syncing:{isSyncing ? "yes" : "no"}</span>
      <span>pending:{pendingCount}</span>
    </div>
  );
}

function setNavigatorOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", {
    configurable: true,
    value,
  });
}

beforeEach(() => {
  syncPendingEnrichmentQueueMock.mockReset();
  setNavigatorOnline(true);
  useInventoryStore.setState({
    hasHydrated: true,
    hydrate: vi.fn().mockResolvedValue(undefined),
    items: [],
    pendingEnrichmentIds: [],
  });
});

it("hydrates the inventory store when the shell has not loaded it yet", async () => {
  const hydrate = vi.fn().mockResolvedValue(undefined);
  useInventoryStore.setState({
    hasHydrated: false,
    hydrate,
    items: [],
    pendingEnrichmentIds: [],
  });

  render(<PendingEnrichmentHarness />);

  await waitFor(() => expect(hydrate).toHaveBeenCalledTimes(1));
});

it("starts a background sync when online pending work exists", async () => {
  const updateItem = vi.fn().mockResolvedValue(undefined);
  const item = {
    id: "1f4a4f4a-7fd3-4ce3-bfbc-27229d9b5c11",
    barcode: "737628064502",
    name: "Desk Lamp",
    brand: null,
    appCategory: "other",
    sourceCategoryRaw: null,
    room: "office",
    quantity: 1,
    notes: "",
    imageUrl: null,
    source: "scan",
    barcodeLookupStatus: "pending",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  } as const;

  syncPendingEnrichmentQueueMock.mockResolvedValue(undefined);
  useInventoryStore.setState({
    hasHydrated: true,
    items: [item],
    pendingEnrichmentIds: [item.id],
    updateItem,
  });

  render(<PendingEnrichmentHarness />);

  await waitFor(() => expect(syncPendingEnrichmentQueueMock).toHaveBeenCalledTimes(1));
  expect(screen.getByText("online:yes")).toBeInTheDocument();
  expect(screen.getByText("pending:1")).toBeInTheDocument();
});

it("does not start a pending sync while the browser is offline", async () => {
  setNavigatorOnline(false);
  useInventoryStore.setState({
    hasHydrated: true,
    items: [],
    pendingEnrichmentIds: ["pending-item"],
  });

  render(<PendingEnrichmentHarness />);

  await waitFor(() => expect(screen.getByText("online:no")).toBeInTheDocument());
  expect(syncPendingEnrichmentQueueMock).not.toHaveBeenCalled();
});
