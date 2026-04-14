import "fake-indexeddb/auto";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { ItemEditor } from "@/components/inventory/ItemEditor";
import { dbAddItem, dbResetForTests } from "@/lib/db";
import { useInventoryStore } from "@/stores/inventoryStore";
import type { InventoryItem } from "@/types";

const baseItem: InventoryItem = {
  id: "b1c2d3e4-f5a6-4b7c-8d9e-f0a1b2c3d4e5",
  barcode: null,
  name: "Desk Lamp",
  brand: "Lumina",
  appCategory: "electronics",
  sourceCategoryRaw: null,
  room: "office",
  quantity: 2,
  notes: "",
  imageUrl: null,
  source: "manual",
  barcodeLookupStatus: "manual",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

async function seedItem(item: InventoryItem) {
  await dbAddItem(item);
  useInventoryStore.setState({ hasHydrated: true, items: [item], pendingEnrichmentIds: [] });
}

beforeEach(async () => {
  await dbResetForTests();
  useInventoryStore.setState({ hasHydrated: false, items: [], pendingEnrichmentIds: [] });
});

it("renders item name and brand in the form fields", async () => {
  await seedItem(baseItem);
  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  expect(screen.getByDisplayValue("Desk Lamp")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Lumina")).toBeInTheDocument();
});

it("calls onCancel when the Cancel button is clicked", async () => {
  await seedItem(baseItem);
  const onCancel = vi.fn();
  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={onCancel} onDelete={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it("shows a validation error when saving with an empty name", async () => {
  await seedItem(baseItem);
  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Item name"), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(screen.getByText("Item name is required")).toBeInTheDocument();
});

it("persists the updated name and calls onSave", async () => {
  await seedItem(baseItem);
  const onSave = vi.fn();
  render(<ItemEditor item={baseItem} onSave={onSave} onCancel={vi.fn()} onDelete={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Item name"), { target: { value: "Floor Lamp" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(useInventoryStore.getState().items[0]?.name).toBe("Floor Lamp");
});

it("shows the store error when saving fails with an Error", async () => {
  await seedItem(baseItem);
  const updateItemSpy = vi
    .spyOn(useInventoryStore.getState(), "updateItem")
    .mockRejectedValue(new Error("Unable to save changes."));

  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() =>
    expect(screen.getByText("Unable to save changes.")).toBeInTheDocument(),
  );

  updateItemSpy.mockRestore();
});

it("shows a fallback message when saving fails with a non-Error value", async () => {
  await seedItem(baseItem);
  const updateItemSpy = vi
    .spyOn(useInventoryStore.getState(), "updateItem")
    .mockRejectedValue("save failed");

  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() =>
    expect(screen.getByText("Unable to save changes.")).toBeInTheDocument(),
  );

  updateItemSpy.mockRestore();
});

it("deletes the item and calls onDelete", async () => {
  await seedItem(baseItem);
  const onDelete = vi.fn();
  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={onDelete} />);
  fireEvent.click(screen.getByRole("button", { name: `Delete ${baseItem.name}` }));
  await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1));
  expect(useInventoryStore.getState().items).toHaveLength(0);
});

it("shows a fallback message when delete fails with a non-Error value", async () => {
  await seedItem(baseItem);
  const deleteItemSpy = vi
    .spyOn(useInventoryStore.getState(), "deleteItem")
    .mockRejectedValue("delete failed");

  render(<ItemEditor item={baseItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: `Delete ${baseItem.name}` }));

  await waitFor(() =>
    expect(screen.getByText("Unable to delete item.")).toBeInTheDocument(),
  );

  deleteItemSpy.mockRestore();
});

it("disables the decrease button at minimum quantity boundary", async () => {
  const minItem = { ...baseItem, quantity: 1 };
  await seedItem(minItem);
  render(<ItemEditor item={minItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
});

it("disables the increase button at maximum quantity boundary", async () => {
  const maxItem = { ...baseItem, quantity: 9999 };
  await seedItem(maxItem);
  render(<ItemEditor item={maxItem} onSave={vi.fn()} onCancel={vi.fn()} onDelete={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
});
