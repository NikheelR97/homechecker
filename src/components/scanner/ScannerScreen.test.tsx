import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

const fetchProductByBarcodeMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/scanner/ScannerView", () => ({
  ScannerView: ({
    onDetected,
    onManualEntry,
  }: {
    onDetected: (code: string) => void;
    onManualEntry: () => void;
  }) => (
    <div>
      <button type="button" onClick={() => onDetected("737628064502")}>
        Trigger detection
      </button>
      <button type="button" onClick={onManualEntry}>
        Trigger manual entry
      </button>
    </div>
  ),
}));

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");

  return {
    ...actual,
    fetchProductByBarcode: fetchProductByBarcodeMock,
  };
});

import { BarcodeApiClientError } from "@/lib/api";
import { ScannerScreen } from "@/components/scanner/ScannerScreen";
import { dbClearAllForTests, dbResetForTests } from "@/lib/db";
import { useInventoryStore } from "@/stores/inventoryStore";
import { useUiStore } from "@/stores/uiStore";

function resetUiStore() {
  useUiStore.setState({
    activeSheet: null,
    filterCategory: "all",
    scannerActive: true,
    searchQuery: "",
    selectedItemId: null,
    sortBy: "updated-desc",
  });
}

async function resetScannerScreenState() {
  fetchProductByBarcodeMock.mockReset();
  resetUiStore();
  useInventoryStore.setState({
    hasHydrated: false,
    items: [],
    pendingEnrichmentIds: [],
  });
  await dbResetForTests();
}

beforeEach(async () => {
  await resetScannerScreenState();
});

afterEach(async () => {
  await dbClearAllForTests();
});

it("opens the manual entry sheet directly from the scanner controls", async () => {
  render(<ScannerScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Trigger manual entry" }));

  await waitFor(() =>
    expect(screen.getByRole("dialog", { name: "Manual entry" })).toBeInTheDocument(),
  );
});

it("falls back to the pending-manual flow when lookup fails temporarily", async () => {
  fetchProductByBarcodeMock.mockRejectedValue(
    new BarcodeApiClientError({
      code: "TIMEOUT",
      message: "Barcode lookup timed out.",
    }),
  );

  render(<ScannerScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Trigger detection" }));

  await waitFor(() =>
    expect(screen.getByRole("dialog", { name: "Add now, enrich later" })).toBeInTheDocument(),
  );
  expect(screen.getByText(/save the item now and enrich it later/i)).toBeInTheDocument();
});

it("opens the not-found fallback when the lookup resolves to null", async () => {
  fetchProductByBarcodeMock.mockResolvedValue(null);

  render(<ScannerScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Trigger detection" }));

  await waitFor(() =>
    expect(screen.getByRole("dialog", { name: "Add item manually" })).toBeInTheDocument(),
  );
});

it("saves resolved scan results into the inventory store", async () => {
  fetchProductByBarcodeMock.mockResolvedValue({
    barcode: "737628064502",
    title: "Desk Lamp",
    brand: "Lumina",
    categoryRaw: "Office Lighting",
    imageUrl: null,
    manufacturer: "Lumina",
    source: "barcodelookup",
  });

  render(<ScannerScreen />);
  fireEvent.click(screen.getByRole("button", { name: "Trigger detection" }));

  await waitFor(() =>
    expect(screen.getByRole("dialog", { name: "Ready to add" })).toBeInTheDocument(),
  );

  fireEvent.click(screen.getByRole("button", { name: "Add to inventory" }));

  await waitFor(() => expect(useInventoryStore.getState().items[0]?.name).toBe("Desk Lamp"));
  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "Ready to add" })).toBeNull(),
  );
});
