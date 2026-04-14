import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { ScanResultSheet } from "@/components/scanner/ScanResultSheet";
import type { ScanSaveDraft } from "@/types";

type SaveHandler = (draft: ScanSaveDraft) => Promise<void>;

function renderResolvedSheet(onSave: SaveHandler) {
  render(
    <ScanResultSheet
      open
      saving={false}
      state={{
        barcode: "737628064502",
        kind: "resolved",
        product: {
          barcode: "737628064502",
          title: "Desk Lamp",
          brand: "Lumina",
          categoryRaw: "Office Lighting",
          imageUrl: null,
          manufacturer: "Lumina",
          source: "barcodelookup",
        },
      }}
      onClose={() => {}}
      onSave={onSave}
    />,
  );
}

function renderPendingSheet(onSave: SaveHandler) {
  render(
    <ScanResultSheet
      open
      saving={false}
      state={{
        barcode: "12345678",
        kind: "pending",
        message: "Lookup failed. Save and retry later.",
      }}
      onClose={() => {}}
      onSave={onSave}
    />,
  );
}

it("submits resolved product drafts with the suggested defaults", async () => {
  const onSave = vi.fn<SaveHandler>().mockResolvedValue(undefined);

  renderResolvedSheet(onSave);
  fireEvent.click(screen.getByRole("button", { name: "Add to inventory" }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith({
      barcode: "737628064502",
      kind: "resolved",
      product: {
        barcode: "737628064502",
        title: "Desk Lamp",
        brand: "Lumina",
        categoryRaw: "Office Lighting",
        imageUrl: null,
        manufacturer: "Lumina",
        source: "barcodelookup",
      },
      quantity: 1,
      room: "office",
    }),
  );
});

it("submits pending manual drafts with the edited name and category", async () => {
  const onSave = vi.fn<SaveHandler>().mockResolvedValue(undefined);

  renderPendingSheet(onSave);
  fireEvent.change(screen.getByLabelText("Item name"), {
    target: { value: "Storage Bin" },
  });
  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "office" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add to inventory" }));

  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith({
      appCategory: "office",
      barcode: "12345678",
      kind: "manual",
      name: "Storage Bin",
      quantity: 1,
      reason: "pending",
      room: "office",
    }),
  );
});

it("renders loading and save-error branches without exposing a broken CTA", async () => {
  const onSave = vi
    .fn<SaveHandler>()
    .mockRejectedValueOnce(new Error("Inventory is at capacity"));
  const { rerender } = render(
    <ScanResultSheet
      open
      saving={false}
      state={{
        barcode: "12345678",
        kind: "loading",
      }}
      onClose={() => {}}
      onSave={onSave}
    />,
  );

  expect(screen.queryByRole("button", { name: "Add to inventory" })).toBeNull();

  rerender(
    <ScanResultSheet
      open
      saving={false}
      state={{
        barcode: "12345678",
        kind: "not-found",
        message: "No product was found.",
      }}
      onClose={() => {}}
      onSave={onSave}
    />,
  );

  fireEvent.change(screen.getByLabelText("Item name"), {
    target: { value: "Mystery Box" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add to inventory" }));

  await waitFor(() =>
    expect(screen.getByText("Inventory is at capacity")).toBeInTheDocument(),
  );
});
